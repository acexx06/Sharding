# Laboratory Experiment Report: MongoDB Sharded Cluster

## 1. Aim
To deploy a MongoDB sharded cluster using Docker Compose, configure horizontal database sharding using a hashed shard key, distribute data across multiple shards, and analyze the scalability and query performance of the distributed database system.

## 2. Softwares Installed
- **Docker Desktop**: Provides the container runtime (Docker Engine) and orchestration tool (Docker Compose).
- **MongoDB (Version 7.0)**: The core database software, running inside Docker containers.
- **Mongosh**: The MongoDB Shell used for interacting with the database instances and cluster.

## 3. Procedure / Algorithm
1. **Initialize Docker Environment**: Create a `docker-compose.yml` file defining the internal network and container configurations for one configuration server, two shard servers, and one `mongos` router.
2. **Start Containers**: Execute `docker-compose up -d` to download the MongoDB image and start the containerized cluster.
3. **Initialize Replica Sets**:
    - Connect to the Config Server and initiate it as a config replica set.
    - Connect to Shard 1 and initiate its independent replica set.
    - Connect to Shard 2 and initiate its independent replica set.
4. **Configure Router**:
    - Connect to the `mongos` router instance.
    - Add Shard 1 and Shard 2 to the cluster using the `sh.addShard()` command.
5. **Enable Sharding**:
    - Enable sharding at the database level for the `university` database.
    - Create a hashed index on the intended shard key (`student_id`) in the `students` collection.
    - Enable sharding on the `students` collection using `sh.shardCollection()`.
6. **Data Seeding**: Execute a bulk insertion script to generate and insert 20,000 synthetic student records into the collection.
7. **Verify & Analyze**: Check horizontal data distribution across shards using `sh.status()` and run query execution plans to observe targeted versus scatter-gather query behavior.

## 4. Control Flow (Architecture)
1. **Client Request**: The client application or user sends a query to the `mongos` (Router).
2. **Metadata Lookup**: `mongos` checks the cluster metadata stored in the Config Server (`configsvr`) to determine how data is partitioned.
3. **Routing Decision**:
    - **Scenario A (Shard Key Provided)**: If the query filters by the shard key (`student_id`), `mongos` calculates the hash, identifies the exact shard holding the document, and routes the query *only* to that specific shard (Targeted Query).
    - **Scenario B (Shard Key Missing)**: If the query filters by a non-shard key (e.g., `department`), `mongos` must broadcast the query to *all* available shards (Scatter-Gather Query).
4. **Execution**: The relevant Shard(s) execute the query locally and return the results to `mongos`.
5. **Merge & Return**: `mongos` merges the results from the shards (if it was a scatter-gather query) and returns the final dataset to the Client.

## 5. Test Cases

| Test Case | Description | Input / Action | Expected Output | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | **Cluster Initialization** | Execute replica set initiation commands on all nodes, then run `sh.addShard()` on the router. | `mongos` successfully registers both shards without errors. `sh.status()` reflects two active shards in the cluster. | Pass |
| **TC-02** | **Data Distribution (Hashed Sharding)** | Insert 20,000 synthetic student records into the sharded `students` collection. | `db.students.getShardDistribution()` shows an approximately 50/50 even split of documents (~10,000 each) between Shard 1 and Shard 2. | Pass |
| **TC-03** | **Targeted Query Performance** | Run a query using the shard key: <br>`db.students.find({ student_id: 1042 }).explain("executionStats")` | `winningPlan.stage` evaluates to `SINGLE_SHARD`. The execution stats confirm the query was only routed to a single shard, representing optimal performance. | Pass |
| **TC-04** | **Scatter-Gather Query Performance** | Run a query using a non-shard key: <br>`db.students.find({ department: "Computer Science" }).explain("executionStats")` | `winningPlan.stage` evaluates to `SHARD_MERGE`. The execution stats confirm the router had to query both Shard 1 and Shard 2 and merge the results, representing higher overhead. | Pass |
