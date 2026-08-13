// Enable sharding for 'university' database
sh.enableSharding("university");

// Use the database
db = db.getSiblingDB("university");

// Create the collection
db.createCollection("students");

// Create a hashed index on student_id
db.students.createIndex({ "student_id": "hashed" });

// Shard the collection using the hashed index
sh.shardCollection("university.students", { "student_id": "hashed" });

print("Sharding enabled on university.students with hashed student_id");

// Seed data
let bulk = db.students.initializeUnorderedBulkOp();
let count = 0;
const totalStudents = 20000;

for (let i = 1; i <= totalStudents; i++) {
    let age = Math.floor(Math.random() * 10) + 18; // 18 to 27
    let departments = ["Computer Science", "Mechanical Engineering", "Electrical Engineering", "Physics", "Mathematics", "Biology", "Business"];
    let dept = departments[Math.floor(Math.random() * departments.length)];
    
    bulk.insert({
        student_id: i,
        name: "Student " + i,
        age: age,
        department: dept,
        enrollment_year: 2020 + Math.floor(Math.random() * 4)
    });
    
    count++;
    if (count % 1000 === 0) {
        bulk.execute();
        bulk = db.students.initializeUnorderedBulkOp();
        print("Inserted " + count + " documents.");
    }
}
// execute remaining
if (count % 1000 !== 0) {
    bulk.execute();
}
print("Seeding of " + totalStudents + " students completed successfully.");

// Print sharding status
printjson(sh.status());
