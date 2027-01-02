import 'package:flutter_test/flutter_test.dart';

import 'package:forex_journal_app/main.dart';
import 'package:forex_journal_app/services/api_client.dart';
import 'package:forex_journal_app/services/auth_service.dart';
import 'package:forex_journal_app/services/token_storage.dart';

void main() {
  late AuthService authService;

  setUp(() {
    final tokenStorage = TokenStorage();
    final apiClient = ApiClient(tokenStorage);

    authService = AuthService(apiClient: apiClient, tokenStorage: tokenStorage);
  });

  testWidgets('Login screen displays correctly', (WidgetTester tester) async {
    await tester.pumpWidget(ForexJournalApp(authService: authService));

    expect(find.text('Welcome Back'), findsOneWidget);
    expect(find.text('Sign in to continue'), findsOneWidget);
    expect(find.text('Email Address'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Remember Me'), findsOneWidget);
    expect(find.text('Forgot Password?'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });

  testWidgets('Registration screen opens correctly', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(ForexJournalApp(authService: authService));

    await tester.tap(find.text('Sign Up'));
    await tester.pumpAndSettle();

    expect(find.text('Create Account'), findsOneWidget);
    expect(find.text('Full Name'), findsOneWidget);
    expect(find.text('Email Address'), findsOneWidget);
    expect(find.text('Confirm Password'), findsOneWidget);
    expect(find.text('Terms & Conditions'), findsOneWidget);
    expect(find.text('Register'), findsOneWidget);
  });

  testWidgets('Login form validates empty fields', (WidgetTester tester) async {
    await tester.pumpWidget(ForexJournalApp(authService: authService));

    await tester.tap(find.text('Login'));
    await tester.pumpAndSettle();

    expect(find.text('Email is required.'), findsOneWidget);
    expect(find.text('Password is required.'), findsOneWidget);
  });
}
