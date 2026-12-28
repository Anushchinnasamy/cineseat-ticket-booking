package com.cineseat.booking.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

@RestController
@RequestMapping("/api/booking/payment")
@CrossOrigin
public class PaymentController {
    private final String keyId;
    private final String keySecret;
    private final RestClient http = RestClient.create();

    public PaymentController(
        @Value("${RAZORPAY_KEY_ID:}") String keyId,
        @Value("${RAZORPAY_KEY_SECRET:}") String keySecret
    ) {
        this.keyId = keyId;
        this.keySecret = keySecret;
    }

    @PostMapping("/order")
    public ResponseEntity<Map<String, Object>> createOrder(@RequestBody Map<String, Object> body) {
        if (keyId.isBlank() || keySecret.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Razorpay keys are not configured on server."));
        }
        int amountInRupees = 0;
        try {
            amountInRupees = Integer.parseInt(String.valueOf(body.getOrDefault("amount", 0)));
        } catch (Exception ignored) {}
        if (amountInRupees <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid payment amount."));
        }

        int amountPaise = amountInRupees * 100;
        String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
        try {
            Map<?, ?> order = http.post()
                .uri("https://api.razorpay.com/v1/orders")
                .header("Authorization", "Basic " + auth)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "amount", amountPaise,
                    "currency", "INR",
                    "receipt", "cs_" + System.currentTimeMillis()
                ))
                .retrieve()
                .body(Map.class);
            if (order == null || order.get("id") == null) {
                return ResponseEntity.internalServerError().body(Map.of("message", "Could not create Razorpay order."));
            }
            return ResponseEntity.ok(Map.of(
                "orderId", String.valueOf(order.get("id")),
                "keyId", keyId,
                "amount", amountPaise,
                "currency", "INR"
            ));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("message", "Razorpay order failed: " + e.getMessage()));
        }
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(@RequestBody Map<String, Object> body) {
        String orderId = String.valueOf(body.getOrDefault("razorpay_order_id", ""));
        String paymentId = String.valueOf(body.getOrDefault("razorpay_payment_id", ""));
        String signature = String.valueOf(body.getOrDefault("razorpay_signature", ""));
        if (orderId.isBlank() || paymentId.isBlank() || signature.isBlank() || keySecret.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("verified", false, "message", "Missing payment verification fields."));
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(
                mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8))
            );
            boolean ok = MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8)
            );
            if (!ok) {
                return ResponseEntity.badRequest().body(Map.of("verified", false, "message", "Payment signature mismatch."));
            }
            return ResponseEntity.ok(Map.of("verified", true, "paymentId", paymentId));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("verified", false, "message", "Verification error."));
        }
    }
}
