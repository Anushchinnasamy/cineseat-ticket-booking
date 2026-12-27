package com.cineseat.booking.repository;

import com.cineseat.booking.model.OutboxEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, Long> {
    long countByStatus(String status);
    List<OutboxEvent> findTop20ByOrderByCreatedAtDesc();
}
