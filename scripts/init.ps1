Write-Host "Initializing config server..."
"rs.initiate({_id: 'configRS', configsvr: true, members: [{_id: 0, host: 'configsvr:27019'}]})" | docker exec -i configsvr mongosh --port 27019

Write-Host "Waiting for config server to initialize (5s)..."
Start-Sleep -Seconds 5

Write-Host "Initializing shard 1..."
"rs.initiate({_id: 'shard1RS', members: [{_id: 0, host: 'shard1:27018'}]})" | docker exec -i shard1 mongosh --port 27018

Write-Host "Initializing shard 2..."
"rs.initiate({_id: 'shard2RS', members: [{_id: 0, host: 'shard2:27020'}]})" | docker exec -i shard2 mongosh --port 27020

Write-Host "Waiting for shards to initialize (15s)..."
Start-Sleep -Seconds 15

Write-Host "Adding shards to mongos..."
"sh.addShard('shard1RS/shard1:27018')" | docker exec -i mongos mongosh
"sh.addShard('shard2RS/shard2:27020')" | docker exec -i mongos mongosh

Write-Host "Cluster initialization complete!"
