package com.cineseat.catalog.repository;
import com.cineseat.catalog.model.EventItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface EventRepository extends JpaRepository<EventItem,Long>{List<EventItem> findByCity(String city);}
