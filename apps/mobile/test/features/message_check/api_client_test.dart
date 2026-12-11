import 'package:flutter_test/flutter_test.dart';
import 'package:trustlens/core/api_client.dart';
import 'package:trustlens/features/message_check/models.dart';

void main() {
  group('ApiClient', () {
    test('cacheResult stores and getCachedResult retrieves a result', () {
      final checkId = 'test-check-123';
      final result = CheckResult(
        checkId: checkId,
        classification: 'suspicious',
        confidence: 'medium',
        summary: 'Test summary',
        signals: [],
        limitations: [],
        recommendedActions: [],
        language: 'en',
        createdAt: DateTime.now().toIso8601String(),
      );

      ApiClient.cacheResult(checkId, result);
      final cached = ApiClient.getCachedResult(checkId);

      expect(cached, isNotNull);
      expect(cached!.checkId, equals(checkId));
      expect(cached!.classification, equals('suspicious'));
    });

    test('getCachedResult returns null for unknown checkId', () {
      final cached = ApiClient.getCachedResult('nonexistent');
      expect(cached, isNull);
    });

    test('ApiResult.success creates a successful result', () {
      final result = CheckResult(
        checkId: 'abc123',
        classification: 'suspicious',
        confidence: 'medium',
        summary: 'Test summary',
        signals: [],
        limitations: [],
        recommendedActions: [],
        language: 'en',
        createdAt: DateTime.now().toIso8601String(),
      );
      final apiResult = ApiResult.success(result, checkId: 'abc123');

      expect(apiResult.isSuccess, isTrue);
      expect(apiResult.isFailure, isFalse);
      expect(apiResult.value, equals(result));
      expect(apiResult.checkId, equals('abc123'));
      expect(apiResult.errorCode, isNull);
    });

    test('ApiResult.failure creates a failed result', () {
      final apiResult = ApiResult.failure(ApiErrorCode.server);

      expect(apiResult.isSuccess, isFalse);
      expect(apiResult.isFailure, isTrue);
      expect(apiResult.value, isNull);
      expect(apiResult.checkId, isNull);
      expect(apiResult.errorCode, equals(ApiErrorCode.server));
    });
  });

  group('CheckResult.fromJson', () {
    test('deserializes a full response', () {
      final json = {
        'checkId': 'check_123',
        'classification': 'high_risk',
        'confidence': 'high',
        'summary': 'High risk with high confidence.',
        'signals': [
          {
            'type': 'credential_request',
            'severity': 'high',
            'source': 'content_analysis',
            'explanation': 'The message asks for credentials.',
          }
        ],
        'limitations': ['Sender not verified.'],
        'recommendedActions': ['Do not tap links.'],
        'language': 'en',
        'createdAt': '2026-02-23T12:00:00.000Z',
      };

      final result = CheckResult.fromJson(json);

      expect(result.checkId, equals('check_123'));
      expect(result.classification, equals('high_risk'));
      expect(result.confidence, equals('high'));
      expect(result.summary, equals('High risk with high confidence.'));
      expect(result.signals.length, equals(1));
      expect(result.signals.first.type, equals('credential_request'));
      expect(result.signals.first.explanation, equals('The message asks for credentials.'));
      expect(result.limitations, equals(['Sender not verified.']));
      expect(result.recommendedActions, equals(['Do not tap links.']));
    });

    test('handles missing optional fields', () {
      final json = <String, dynamic>{
        'checkId': 'minimal',
        'classification': 'uncertain',
      };

      final result = CheckResult.fromJson(json);

      expect(result.checkId, equals('minimal'));
      expect(result.classification, equals('uncertain'));
      expect(result.confidence, equals('low'));
      expect(result.summary, isEmpty);
      expect(result.signals, isEmpty);
      expect(result.limitations, isEmpty);
      expect(result.recommendedActions, isEmpty);
    });
  });
}
