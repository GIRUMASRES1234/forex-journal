import 'package:flutter/material.dart';

import 'screens/auth/login_screen.dart';
import 'services/api_client.dart';
import 'services/auth_service.dart';
import 'services/token_storage.dart';
import 'theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();

  final tokenStorage = TokenStorage();

  final apiClient = ApiClient(tokenStorage);

  final authService = AuthService(
    apiClient: apiClient,
    tokenStorage: tokenStorage,
  );

  runApp(ForexJournalApp(authService: authService));
}

class ForexJournalApp extends StatelessWidget {
  final AuthService authService;

  const ForexJournalApp({super.key, required this.authService});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Forex Journal',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.darkTheme,
      home: LoginScreen(authService: authService),
    );
  }
}
