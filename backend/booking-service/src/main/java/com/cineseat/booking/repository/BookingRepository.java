package com.cineseat.booking.repository;

import com.cineseat.booking.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByIdempotencyKey(String idempotencyKey);
    Optional<Booking> findByBookingCode(String bookingCode);
    List<Booking> findByHolderOrderByCreatedAtDesc(String holder);
}
