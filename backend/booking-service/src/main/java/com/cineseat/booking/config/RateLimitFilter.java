package com.cineseat.booking.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitFilter implements Filter {
    private static final int MAX_REQUESTS_PER_MIN = 120;
    private static final long WINDOW_MS = 60_000L;
    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
        throws IOException, ServletException {
        if (request instanceof HttpServletRequest req && response instanceof HttpServletResponse res) {
            String key = req.getRemoteAddr() == null ? "unknown" : req.getRemoteAddr();
            long now = System.currentTimeMillis();
            Deque<Long> hits = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
            synchronized (hits) {
                while (!hits.isEmpty() && now - hits.peekFirst() > WINDOW_MS) {
                    hits.pollFirst();
                }
                if (hits.size() >= MAX_REQUESTS_PER_MIN) {
                    res.setStatus(429);
                    res.setHeader("Retry-After", "60");
                    res.setContentType("application/json");
                    res.getWriter().write("{\"message\":\"Rate limit exceeded. Please try again in a minute.\"}");
                    return;
                }
                hits.addLast(now);
            }
        }
        chain.doFilter(request, response);
    }
}
