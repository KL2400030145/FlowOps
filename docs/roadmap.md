# Advanced roadmap

1. Replace H2 with PostgreSQL and add Flyway migrations.
2. Add supplier, purchase-order, shipment and delivery-history domain models.
3. Compute supplier reliability from on-time delivery rate, lead-time variance and defect rate.
4. Add role-based authentication and audit history.
5. Publish shipment status changes to Kafka and consume them into an event projection.
6. Train and evaluate forecasting models using time-based train/test splits; compare against a seasonal-naive baseline.
7. Add explainable scenario assumptions and persist every simulation run.
8. Add warehouse transfer recommendations with capacity and transport-cost constraints.
9. Add tests, observability, Docker images and CI.

Do not present roadmap items as implemented until they are built and tested.
