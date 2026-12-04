import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../shared/widgets/dr_qr_scanner_dialog.dart';
import 'driver_meter_screen.dart';

/// 덤프링 하이브리드 WebView 껍데기 화면
/// - 모든 일반 UI/업무 화면은 dumpring_web(Next.js)을 로드
/// - GPS 주행 미터기, 오버레이, 티맵 실행, QR 카메라 스캔만 네이티브 브리지로 실행
class HybridWebViewScreen extends StatefulWidget {
  final String initialUrl;

  const HybridWebViewScreen({
    super.key,
    this.initialUrl = 'https://dumpring-platform-backend.vercel.app/?app=1',
  });

  @override
  State<HybridWebViewScreen> createState() => _HybridWebViewScreenState();
}

class _HybridWebViewScreenState extends State<HybridWebViewScreen> {
  late final WebViewController _controller;
  bool _isLoading = true;
  String? _errorMessage;

  String _cachedToken = '';
  Map<String, dynamic> _cachedUser = {};

  @override
  void initState() {
    super.initState();
    _loadSavedAuth();
    _initWebView();
  }

  Future<void> _loadSavedAuth() async {
    final prefs = await SharedPreferences.getInstance();
    _cachedToken = prefs.getString('hybrid_token') ?? prefs.getString('token') ?? '';
    final userRaw = prefs.getString('hybrid_user');
    if (userRaw != null && userRaw.isNotEmpty) {
      try {
        _cachedUser = jsonDecode(userRaw) as Map<String, dynamic>;
      } catch (_) {}
    }
  }

  void _initWebView() {
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFF9FAFB))
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (_) {
            if (mounted) {
              setState(() {
                _isLoading = true;
                _errorMessage = null;
              });
            }
          },
          onPageFinished: (_) {
            if (mounted) {
              setState(() => _isLoading = false);
            }
          },
          onWebResourceError: (error) {
            if (error.isForMainFrame == true && mounted) {
              setState(() {
                _isLoading = false;
                _errorMessage = '화면을 불러오지 못했습니다. (${error.description})';
              });
            }
          },
        ),
      )
      ..addJavaScriptChannel(
        'DumpringBridge',
        onMessageReceived: (JavaScriptMessage message) {
          _handleBridgeMessage(message.message);
        },
      )
      ..loadRequest(Uri.parse(widget.initialUrl));
  }

  Future<void> _sendCallback({
    String? requestId,
    required String action,
    required bool ok,
    Map<String, dynamic>? data,
    String? error,
  }) async {
    final response = jsonEncode({
      'requestId': requestId,
      'action': action,
      'ok': ok,
      'data': data,
      'error': error,
    });
    await _controller.runJavaScript(
      'window.onDumpringNativeCallback && window.onDumpringNativeCallback($response);',
    );
  }

  Future<void> _handleBridgeMessage(String raw) async {
    String? requestId;
    String action = '';
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      requestId = decoded['requestId']?.toString();
      action = decoded['action']?.toString() ?? '';
      final payload = (decoded['payload'] as Map<String, dynamic>?) ?? {};

      switch (action) {
        case 'GET_ENV':
          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: true,
            data: {
              'platform': Theme.of(context).platform.name,
              'isNativeApp': true,
              'version': '1.0.0',
            },
          );
          break;

        case 'SYNC_AUTH':
          final token = payload['token']?.toString() ?? '';
          final user = (payload['user'] as Map<String, dynamic>?) ?? {};
          _cachedToken = token;
          _cachedUser = user;
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('hybrid_token', token);
          await prefs.setString('hybrid_user', jsonEncode(user));
          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: true,
            data: {'ok': true},
          );
          break;

        case 'LOGOUT':
          _cachedToken = '';
          _cachedUser = {};
          final prefs = await SharedPreferences.getInstance();
          await prefs.remove('hybrid_token');
          await prefs.remove('hybrid_user');
          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: true,
            data: {'ok': true},
          );
          break;

        case 'START_METER':
          if (_cachedToken.isEmpty) {
            await _sendCallback(
              requestId: requestId,
              action: action,
              ok: false,
              error: '인증 세션이 없습니다. 다시 로그인해 주세요.',
            );
            return;
          }
          final ticketId = int.tryParse(payload['ticketId']?.toString() ?? '') ?? 0;
          final ticket = payload['ticket'] as Map<String, dynamic>?;
          int completedFare = 0;

          if (!mounted) return;
          await Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => DriverMeterScreen(
                user: _cachedUser,
                token: _cachedToken,
                ticketId: ticketId,
                initialTicket: ticket,
                onDriveCompleted: (earnings) {
                  completedFare = earnings;
                },
              ),
            ),
          );

          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: true,
            data: {'action': 'complete', 'fare': completedFare},
          );
          break;

        case 'LAUNCH_NAVI':
          final name = payload['name']?.toString() ?? '목적지';
          final lat = payload['lat'];
          final lng = payload['lng'];
          final address = payload['address']?.toString() ?? name;

          Uri uri;
          if (lat != null && lng != null) {
            uri = Uri.parse(
              'tmap://route?goalname=${Uri.encodeComponent(name)}&goalx=$lng&goaly=$lat',
            );
          } else {
            uri = Uri.parse(
              'tmap://search?name=${Uri.encodeComponent(address)}',
            );
          }

          bool launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
          if (!launched) {
            final fallback = Uri.parse(
              'https://map.kakao.com/link/search/${Uri.encodeComponent(address)}',
            );
            launched = await launchUrl(fallback, mode: LaunchMode.externalApplication);
          }
          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: launched,
            data: {'launched': launched},
          );
          break;

        case 'SCAN_QR':
          if (!mounted) return;
          final title = payload['title']?.toString() ?? 'QR 스캔';
          final description =
              payload['description']?.toString() ?? '상·하차 전표 QR 코드를 사각형 안에 맞춰주세요.';
          final scanned = await DrQrScannerDialog.scan(
            context,
            title: title,
            description: description,
          );
          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: scanned != null && scanned.isNotEmpty,
            data: {'rawPayload': scanned},
            error: scanned == null ? '스캔이 취소되었습니다.' : null,
          );
          break;

        default:
          await _sendCallback(
            requestId: requestId,
            action: action,
            ok: false,
            error: '지원하지 않는 브리지 액션: $action',
          );
      }
    } catch (e) {
      await _sendCallback(
        requestId: requestId,
        action: action,
        ok: false,
        error: e.toString(),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        if (await _controller.canGoBack()) {
          await _controller.goBack();
        } else if (context.mounted) {
          Navigator.of(context).maybePop();
        }
      },
      child: Scaffold(
        body: SafeArea(
          child: Stack(
            children: [
              if (_errorMessage != null)
                Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.wifi_off_rounded, size: 48, color: Colors.grey),
                        const SizedBox(height: 12),
                        Text(
                          _errorMessage!,
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 16),
                        ElevatedButton.icon(
                          onPressed: () {
                            setState(() {
                              _errorMessage = null;
                              _isLoading = true;
                            });
                            _controller.loadRequest(Uri.parse(widget.initialUrl));
                          },
                          icon: const Icon(Icons.refresh),
                          label: const Text('다시 시도'),
                        ),
                      ],
                    ),
                  ),
                )
              else
                WebViewWidget(controller: _controller),
              if (_isLoading)
                const Positioned(
                  top: 0,
                  left: 0,
                  right: 0,
                  child: LinearProgressIndicator(minHeight: 3),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
