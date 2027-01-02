import 'package:dio/dio.dart';

import 'api_client.dart';
import 'token_storage.dart';

class AuthService {
  final ApiClient apiClient;
  final TokenStorage tokenStorage;

  AuthService({required this.apiClient, required this.tokenStorage});

  // =====================================
  // REGISTER
  // =====================================

  Future<Map<String, dynamic>> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    try {
      final response = await apiClient.dio.post(
        '/auth/register',
        data: {
          'fullName': fullName.trim(),
          'email': email.trim(),
          'password': password,
        },
      );

      final data = Map<String, dynamic>.from(response.data);

      if (data['success'] != true || data['token'] == null) {
        throw Exception(data['message'] ?? 'Registration failed.');
      }

      await tokenStorage.saveToken(data['token'].toString());

      return data;
    } on DioException catch (error) {
      throw Exception(_getErrorMessage(error));
    }
  }



  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await apiClient.dio.post(
        '/auth/login',
        data: {'email': email.trim(), 'password': password},
      );

      final data = Map<String, dynamic>.from(response.data);

      if (data['success'] != true || data['token'] == null) {
        throw Exception(data['message'] ?? 'Login failed.');
      }

      await tokenStorage.saveToken(data['token'].toString());

      return data;
    } on DioException catch (error) {
      throw Exception(_getErrorMessage(error));
    }
  }

  // =====================================
  // LOGOUT
  // =====================================

  Future<void> logout() async {
    await tokenStorage.deleteToken();
  }

 

  String _getErrorMessage(DioException error) {
    if (error.response?.data is Map) {
      final data = error.response!.data;

      return data['message']?.toString() ?? 'Authentication request failed.';
    }

    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return 'Connection timed out. Please try again.';
    }

    if (error.type == DioExceptionType.connectionError) {
      return 'Cannot connect to the server. Check your API address and server.';
    }

    return error.message ?? 'Something went wrong.';
  }
}
