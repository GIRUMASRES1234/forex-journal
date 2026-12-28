import 'dart:math' as math;
import 'package:flutter/material.dart';

class AuthColors {
  static const navy = Color(0xFF071321);
  static const blue = Color(0xFF087BFF);
  static const electricBlue = Color(0xFF1647FF);
  static const lightBlue = Color(0xFF66A9FF);
  static const green = Color(0xFF20C997);
  static const red = Color(0xFFFF6675);
  static const muted = Color(0xFFB2BED0);
}

// ==========================================
// TRADING CHART BACKGROUND
// ==========================================

class AuthBackground extends StatelessWidget {
  const AuthBackground({super.key});

  @override
  Widget build(BuildContext context) {
    return Positioned.fill(
      child: Stack(
        fit: StackFit.expand,
        children: [
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Color(0xFF050D1A),
                  Color(0xFF10283D),
                  Color(0xFF071321),
                ],
              ),
            ),
          ),
          CustomPaint(painter: TradingChartPainter()),
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.transparent,
                  AuthColors.navy.withValues(alpha: 0.12),
                  AuthColors.navy.withValues(alpha: 0.60),
                ],
                stops: const [0.0, 0.58, 1.0],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class TradingChartPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = const Color(0xFF8AA6C0).withValues(alpha: 0.13)
      ..strokeWidth = 1;

    // Grid lines
    for (int i = 0; i <= 8; i++) {
      final y = size.height * i / 8;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    for (int i = 0; i <= 6; i++) {
      final x = size.width * i / 6;
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }

    // Candlestick data: open, close, high, low.
    const candles = [
      [0.73, 0.67, 0.63, 0.77],
      [0.67, 0.65, 0.61, 0.71],
      [0.65, 0.70, 0.62, 0.73],
      [0.70, 0.62, 0.59, 0.74],
      [0.62, 0.57, 0.53, 0.65],
      [0.57, 0.60, 0.54, 0.64],
      [0.60, 0.68, 0.57, 0.72],
      [0.68, 0.75, 0.64, 0.79],
      [0.75, 0.72, 0.68, 0.80],
      [0.72, 0.63, 0.59, 0.76],
      [0.63, 0.55, 0.51, 0.67],
      [0.55, 0.48, 0.44, 0.59],
      [0.48, 0.43, 0.39, 0.53],
      [0.43, 0.47, 0.40, 0.52],
      [0.47, 0.38, 0.34, 0.50],
      [0.38, 0.31, 0.27, 0.42],
      [0.31, 0.36, 0.28, 0.40],
      [0.36, 0.43, 0.33, 0.47],
      [0.43, 0.39, 0.35, 0.47],
      [0.39, 0.32, 0.28, 0.43],
      [0.32, 0.27, 0.23, 0.36],
      [0.27, 0.33, 0.25, 0.37],
      [0.33, 0.25, 0.21, 0.36],
      [0.25, 0.19, 0.15, 0.28],
      [0.19, 0.23, 0.16, 0.27],
      [0.23, 0.15, 0.11, 0.26],
      [0.15, 0.12, 0.08, 0.19],
    ];

    final candleWidth = size.width / (candles.length * 1.8);
    final gap = candleWidth * 0.8;

    final chartHeight = size.height * 0.68;

    // Moving average lines
    final firstPath = Path();
    final secondPath = Path();

    for (int i = 0; i < candles.length; i++) {
      final x = i * (candleWidth + gap) + candleWidth / 2;
      final close = candles[i][1];

      final y1 = chartHeight * (close + 0.10);
      final y2 = chartHeight * (close + 0.17);

      if (i == 0) {
        firstPath.moveTo(x, y1);
        secondPath.moveTo(x, y2);
      } else {
        firstPath.lineTo(x, y1);
        secondPath.lineTo(x, y2);
      }
    }

    canvas.drawPath(
      firstPath,
      Paint()
        ..color = const Color(0xFF23BFA8).withValues(alpha: 0.65)
        ..strokeWidth = 2
        ..style = PaintingStyle.stroke,
    );

    canvas.drawPath(
      secondPath,
      Paint()
        ..color = const Color(0xFF42A5F5).withValues(alpha: 0.65)
        ..strokeWidth = 2
        ..style = PaintingStyle.stroke,
    );

    // Candlesticks
    for (int i = 0; i < candles.length; i++) {
      final candle = candles[i];

      final open = candle[0] * chartHeight;
      final close = candle[1] * chartHeight;
      final high = candle[2] * chartHeight;
      final low = candle[3] * chartHeight;

      final x = i * (candleWidth + gap) + candleWidth / 2;

      final isBullish = close < open;
      final color = isBullish ? AuthColors.green : AuthColors.red;

      final paint = Paint()
        ..color = color.withValues(alpha: 0.90)
        ..strokeWidth = 1.6;

      canvas.drawLine(Offset(x, high), Offset(x, low), paint);

      final bodyTop = math.min(open, close);
      final bodyHeight = math.max((open - close).abs(), 4.0);

      canvas.drawRect(
        Rect.fromLTWH(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight),
        paint,
      );
    }

    // Volume bars
    final volumePaint = Paint()
      ..color = const Color(0xFF2780AC).withValues(alpha: 0.27);

    for (int i = 0; i < candles.length; i++) {
      final x = i * (candleWidth + gap);
      final barHeight = size.height * (0.035 + (i % 5) * 0.012);

      canvas.drawRect(
        Rect.fromLTWH(x, size.height - barHeight, candleWidth, barHeight),
        volumePaint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant TradingChartPainter oldDelegate) {
    return false;
  }
}

// ==========================================
// FOREX JOURNAL LOGO
// ==========================================

class TradingLogo extends StatelessWidget {
  const TradingLogo({super.key, this.size = 108});

  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Container(
            width: size * 0.72,
            height: size * 0.82,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(13),
              gradient: const LinearGradient(
                colors: [
                  Color(0xFF424C5A),
                  Color(0xFF111A28),
                  Color(0xFF050B14),
                ],
              ),
              border: Border.all(color: const Color(0xFF9DA8B8), width: 2),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.65),
                  blurRadius: 16,
                  offset: const Offset(4, 8),
                ),
              ],
            ),
          ),
          Positioned(
            left: size * 0.10,
            child: Column(
              children: List.generate(
                4,
                (_) => Container(
                  width: 9,
                  height: 15,
                  margin: const EdgeInsets.symmetric(vertical: 4),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: const Color(0xFFD6B77A),
                      width: 2.5,
                    ),
                  ),
                ),
              ),
            ),
          ),
          Icon(
            Icons.show_chart_rounded,
            size: size * 0.68,
            color: const Color(0xFF44D9B2),
            shadows: const [Shadow(color: Color(0xFF00BFA5), blurRadius: 12)],
          ),
          Positioned(
            right: size * 0.10,
            bottom: size * 0.10,
            child: Icon(
              Icons.edit_rounded,
              size: size * 0.29,
              color: const Color(0xFFE4C48A),
            ),
          ),
        ],
      ),
    );
  }
}

// ==========================================
// GLASS INPUT FIELD
// ==========================================

class GlassTextField extends StatelessWidget {
  const GlassTextField({
    super.key,
    required this.controller,
    required this.hint,
    required this.icon,
    this.keyboardType,
    this.obscureText = false,
    this.validator,
    this.textInputAction,
    this.suffix,
    this.onSubmitted,
    this.textCapitalization = TextCapitalization.none,
  });

  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final TextInputType? keyboardType;
  final bool obscureText;
  final String? Function(String?)? validator;
  final TextInputAction? textInputAction;
  final Widget? suffix;
  final void Function(String)? onSubmitted;
  final TextCapitalization textCapitalization;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        color: const Color(0xFF9BA9C1).withValues(alpha: 0.20),
        border: Border.all(
          color: const Color(0xFFB7C6DC).withValues(alpha: 0.42),
          width: 1.5,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.18),
            blurRadius: 12,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: TextFormField(
        controller: controller,
        keyboardType: keyboardType,
        obscureText: obscureText,
        validator: validator,
        textInputAction: textInputAction,
        onFieldSubmitted: onSubmitted,
        textCapitalization: textCapitalization,
        style: const TextStyle(color: Colors.white, fontSize: 16),
        decoration: InputDecoration(
          hintText: hint,
          hintStyle: const TextStyle(color: Color(0xFFB6C1D1), fontSize: 16),
          prefixIcon: Icon(icon, color: const Color(0xFFBCC9DB), size: 27),
          suffixIcon: suffix,
          filled: false,
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          errorBorder: InputBorder.none,
          focusedErrorBorder: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 20,
            vertical: 23,
          ),
          errorStyle: const TextStyle(color: Color(0xFFFF8994)),
        ),
      ),
    );
  }
}

// ==========================================
// BLUE GLOW BUTTON
// ==========================================

class AuthPrimaryButton extends StatelessWidget {
  const AuthPrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
  });

  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 66,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(40),
        gradient: const LinearGradient(
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
          colors: [Color(0xFF078BFF), Color(0xFF0755F5), Color(0xFF3025ED)],
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF087BFF).withValues(alpha: 0.48),
            blurRadius: 24,
            spreadRadius: 1,
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onPressed,
          borderRadius: BorderRadius.circular(40),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Row(
              children: [
                const Spacer(),
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                const Spacer(),
                Container(
                  width: 43,
                  height: 43,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.17),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.arrow_forward_rounded,
                    color: Colors.white,
                    size: 28,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
