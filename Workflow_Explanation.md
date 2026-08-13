# MongoDB Sharding Workflow & Code Explanation

If you need to explain how this project works (e.g., to a teacher or in a presentation), use this workflow guide. It breaks down the code into logical steps and provides a plain-English explanation for each part.

---

## 1. Infrastructure Setup (`docker-compose.yml`)

**The Workflow:**
We use Docker to simulate four separate servers on a single machine. 

**The Core Code:**
```yaml
  configsvr:
    command: mongod --configsvr --replSet configRS --bind_ip_all --port 27019
  shard1:
    command: mongod --shardsvr --replSet shard1RS --bind_ip_all --port 27018
  mongos:
    command: mongos --configdb configRS/configsvr:27019 --bind_ip_all --port 27017
```

**How to Explain It:**
> "First, we set up our infrastructure using Docker. We spin up four distinct nodes:
> 1. A **Config Server** (`configsvr`): This stores the 'map' (metadata) of where all the data lives.
> 2. Two **Shard Servers** (`shard1`, `shard2`): These are the actual hard drives storing the split data.
> 3. A **Router** (`mongos`): This acts as the entry point for our application. Notice how the router's code points to the config server (`--configdb`). This allows the router to read the map and know where to send incoming queries."

---

## 2. Initializing the Cluster (`scripts/init.ps1`)

**The Workflow:**
Even though the containers are running, the database software inside them doesn't know they are supposed to work together yet. We must initialize them.

**The Core Code:**
```javascript
// Run on the Config Server and Shards:
rs.initiate({_id: 'configRS', configsvr: true, members: [{_id: 0, host: 'configsvr:27019'}]})

// Run on the Router (mongos):
sh.addShard('shard1RS/shard1:27018')
sh.addShard('shard2RS/shard2:27020')
```

**How to Explain It:**
> "Next, we initialize the cluster. In MongoDB, shards are required to be 'Replica Sets' (for high availability). So, we connect to each individual server and run `rs.initiate()` to activate them. Finally, we connect to the `mongos` router and run `sh.addShard()`. This step officially links the storage shards to the router, completing the cluster network."

---

## 3. Sharding the Database & Seeding Data (`scripts/seed.js`)

**The Workflow:**
By default, MongoDB puts all data on one shard. We have to explicitly tell it to split our specific collection.

**The Core Code:**
```javascript
// Enable sharding for the database
sh.enableSharding("university");

// Create a hashed index on the shard key
db.students.createIndex({ "student_id": "hashed" });

// Tell MongoDB to split the collection using that key
sh.shardCollection("university.students", { "student_id": "hashed" });
```

**How to Explain It:**
> "To actually split the data, we enable sharding on the `university` database. We chose `student_id` as our **Shard Key** and used a **Hashed** strategy. 
> 
> Here is how hashed sharding works: When we insert a student, MongoDB runs a mathematical hash function on their `student_id`. Based on that hash, it randomly but deterministically assigns the document to Shard 1 or Shard 2. This guarantees our 20,000 records are perfectly split 50/50, preventing one server from doing all the work."

---

## 4. How the Query Workflow Operates

When explaining how the system behaves under load, you can contrast two types of queries:

**Scenario A: Targeted Query (Optimal)**
*Code:* `db.students.find({ student_id: 1042 })`
**How to Explain It:** 
> "Because we search using the Shard Key, the `mongos` router hashes the number 1042, checks its map, and instantly knows this student lives on Shard 2. It sends the query *only* to Shard 2. This is extremely fast and is how MongoDB achieves massive horizontal scale."

**Scenario B: Scatter-Gather Query (Heavy)**
*Code:* `db.students.find({ department: "Computer Science" })`
**How to Explain It:** 
> "Because we search using `department` (which is *not* the shard key), the router has no idea where these students live. It is forced to broadcast the query to *both* Shard 1 and Shard 2. Both shards search their local databases, return their results to the router, and the router merges them before giving them to the user. This is heavier and shows why choosing the right shard key is critical for performance."
