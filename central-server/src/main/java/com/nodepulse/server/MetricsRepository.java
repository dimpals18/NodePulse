package com.nodepulse.server;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MetricsRepository extends JpaRepository<SystemMetrics, Long> {

}
