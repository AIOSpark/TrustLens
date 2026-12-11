import 'dart:async';

/// In-memory store for a pending share intent.
///
/// When the user shares text or a link to the app, the Android side
/// passes the data through a platform channel. This store holds the
/// data until the check screen reads it, then clears it.
class ShareIntentStore {
  static String? _data;
  static bool? _isUrl;
  static Function()? _navigateCallback;

  /// Set the pending share data. Triggers navigation if a callback is set.
  static void set(String data, bool isUrl) {
    _data = data;
    _isUrl = isUrl;
    _scheduleNavigate();
  }

  /// Clear the pending data after the screen has consumed it.
  static void clear() {
    _data = null;
    _isUrl = null;
  }

  /// The pending data, if any.
  static String? get data => _data;

  /// Whether the pending data is a URL.
  static bool? get isUrl => _isUrl;

  /// Set a callback to run when data is set. The callback should
  /// navigate to the appropriate screen and clear the store.
  static void setNavigateCallback(Function() callback) {
    _navigateCallback = callback;
    _scheduleNavigate();
  }

  static void _scheduleNavigate() {
    if (_navigateCallback != null && _data != null) {
      _navigateCallback!();
    }
  }
}
