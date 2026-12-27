package com.cineseat.booking.repository;

import com.cineseat.booking.model.SeatLock;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SeatLockRepository extends JpaRepository<SeatLock, Long> {
    List<SeatLock> findByShowId(String showId);
    Optional<SeatLock> findByShowIdAndSeatId(String showId, String seatId);
    void deleteByShowIdAndHolderAndStatus(String showId, String holder, String status);
}
