import "package:flutter/material.dart";
import "../core/theme.dart";

class LoadingView extends StatelessWidget {
  final String message;
  const LoadingView({super.key, this.message = "Checking..."});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const CircularProgressIndicator(
            color: DesignTokens.accent,
          ),
          const SizedBox(height: 16),
          Text(
            message,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ],
      ),
    );
  }
}
