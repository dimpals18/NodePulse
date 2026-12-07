package com.nodepulse.server;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AlertRepository extends JpaRepository<Alert, Long> {

    List<Alert> findByStatus(String status);

    Alert findFirstByHostnameAndMetricTypeAndStatus(
    String hostname,
    String metricType,
    String status
);

}
