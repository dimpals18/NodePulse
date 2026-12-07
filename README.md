# NodePulse

### Real-Time System Monitoring and Alerting Platform

NodePulse is a Java-based system monitoring platform that collects CPU, RAM and disk utilization, sends metrics to a central Spring Boot server, stores monitoring data in MySQL, and visualizes system performance through a web dashboard.

It also evaluates resource usage against predefined thresholds and maintains an alert lifecycle, including active and resolved alerts.

## Features

- **System monitoring:** Collects CPU, RAM and disk utilization using OSHI.
- **Centralized metric ingestion:** Sends monitoring data to a Spring Boot REST API.
- **Database persistence:** Stores metric records and alert information in MySQL.
- **Threshold-based alerting:** Classifies resource usage as WARNING or CRITICAL.
- **Alert lifecycle management:** Tracks active and resolved alerts with resolution timestamps.
- **Duplicate alert prevention:** Updates an existing active alert for the same host and metric instead of creating a new record for every reading.
- **Live dashboard:** Displays system health, resource utilization and performance charts.
- **Historical monitoring:** Provides access to previously collected metrics and alert history.
- **Retry handling:** The monitoring agent retries failed metric submissions.

## Architecture

```mermaid
flowchart TD
    A["Java Monitoring Agent"]
    B["OSHI System Information"]
    C["Spring Boot REST API"]
    D["Alert Service"]
    E[("MySQL Database")]
    F["Web Dashboard"]

    B --> A
    A -->|"HTTP POST /api/metrics"| C
    C --> D
    C --> E
    D --> E
    E -->|"Metrics and alert history"| C
    C -->|"REST API responses"| F
```

### How it works

1. The monitoring agent collects CPU, RAM and disk utilization from the host machine.
2. It sends the collected metrics to the central server through an HTTP POST request.
3. The Spring Boot backend receives and saves the metrics.
4. The alert service evaluates the readings against warning and critical thresholds.
5. Active alerts are updated or resolved when resource usage changes.
6. The dashboard retrieves monitoring data and displays resource utilization, system health and alert information.

## Technology Stack

| Component | Technologies |
|---|---|
| Monitoring agent | Java 25, OSHI 7.8.1 |
| Backend | Java 25, Spring Boot 4.2.0 |
| REST APIs | Spring Web MVC |
| Persistence | Spring Data JPA, Hibernate |
| Database | MySQL |
| Frontend | HTML, CSS, JavaScript |
| Charts | Chart.js |
| Build tools | Maven |

## Alert Thresholds

| Resource | Warning | Critical |
|---|---:|---:|
| CPU | Above 70% | Above 85% |
| RAM | Above 70% | Above 85% |
| Disk | Above 80% | Above 90% |

An alert is marked as resolved when the corresponding resource usage returns to or below its warning threshold.

## Project Structure

```text
NodePulse/
│
├── central-server/
│   └── src/main/
│       ├── java/com/nodepulse/server/
│       │   ├── Alert.java
│       │   ├── AlertController.java
│       │   ├── AlertRepository.java
│       │   ├── AlertService.java
│       │   ├── CentralServerApplication.java
│       │   ├── HealthController.java
│       │   ├── MetricsController.java
│       │   ├── MetricsRepository.java
│       │   └── SystemMetrics.java
│       └── resources/
│
├── monitoring-agent/
│   └── src/main/java/com/nodepulse/agent/
│       ├── App.java
│       ├── CpuMonitor.java
│       ├── MetricsSender.java
│       ├── SystemMetrics.java
│       └── SystemMonitor.java
│
├── dashboard/
│   ├── index.html
│   ├── script.js
│   └── style.css
│
├── database/
├── docs/
└── README.md
```

## Prerequisites

Install the following before running NodePulse:

- Java JDK 25
- Apache Maven
- MySQL Server
- Python (for running the local dashboard server)
- A modern web browser

## Setup and Installation

### 1. Clone the repository

```bash
git clone https://github.com/dimpals18/NodePulse.git
cd NodePulse
```

### 2. Create the MySQL database

Open MySQL and execute:

```sql
CREATE DATABASE nodepulse;
```

### 3. Configure database connection

Create a local configuration file at:

`central-server/application.properties`

Use the following configuration:

```properties
spring.application.name=central-server

spring.datasource.url=jdbc:mysql://localhost:3306/nodepulse
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD}

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true
```

Set your database credentials as environment variables in PowerShell:

```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
```

Do not commit this configuration file or your database credentials to GitHub.

### 4. Start the central server

Open a terminal:

```powershell
cd central-server
.\mvnw.cmd spring-boot:run
```

The backend starts at:

`http://localhost:8080`

### 5. Build and run the monitoring agent

Open another terminal:

```powershell
cd monitoring-agent
mvn clean compile dependency:build-classpath "-Dmdep.outputFile=classpath.txt"
```

Run the agent:

```powershell
java -cp "target/classes;$(Get-Content .\classpath.txt)" com.nodepulse.agent.SystemMonitor
```

The agent collects system metrics and submits them to the central server.

### 6. Start the dashboard

Open another terminal:

```powershell
cd dashboard
py -m http.server 5500
```

Open the dashboard in your browser:

`http://localhost:5500`

Keep the backend and monitoring agent running while using the dashboard.

## REST API Endpoints

### Metrics

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/metrics` | Receive and store system metrics |
| GET | `/api/metrics` | Retrieve the latest in-memory metrics |
| GET | `/api/metrics/history` | Retrieve stored metric history |

### Alerts

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/alerts/active` | Retrieve active alerts |
| GET | `/api/alerts/history` | Retrieve alert history |

### Example metric payload

```json
{
  "hostname": "LAPTOP-EXAMPLE",
  "cpuUsage": 45.5,
  "ramUsage": 72.3,
  "diskUsage": 60.0
}
```

## Current Scope

NodePulse currently demonstrates local host monitoring with a Java monitoring agent, a central backend, MySQL persistence and a browser-based dashboard.

The monitoring agent currently submits metrics to a locally running backend. The project is designed as a foundation for further monitoring and alerting enhancements.

## Future Enhancements

- Multi-host monitoring
- Authentication and role-based access
- Configurable alert thresholds
- Historical analytics and reporting
- Improved agent recovery and metric buffering
- Remote server deployment

## Author

**Dimpal Sharma**

B.Tech Computer Science Engineering — AI & ML

Ramdeobaba University, Nagpur

---

*NodePulse — System insights. Simplified.*