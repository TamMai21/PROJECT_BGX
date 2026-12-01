const mongoose = require('mongoose');
const uri = process.env.DBADMIN || 'mongodb://root:password12345@127.0.0.1:27018/DatabaseParking2?authSource=admin';

async function consolidateHistory(dryRun = true) {
  console.log(`Connecting to MongoDB... (dryRun = ${dryRun})`);
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const all = await db.collection('historyInOut').find({}).toArray();
  console.log(`Total documents before consolidation: ${all.length}`);

  const map = {};
  for (const doc of all) {
    const key = `${doc.userCode}__${doc.stationId}`;
    if (!map[key]) map[key] = [];
    map[key].push(doc);
  }

  let totalMergedGroups = 0;
  let totalDeletedDocs = 0;

  for (const [key, docs] of Object.entries(map)) {
    if (docs.length <= 1) continue;

    totalMergedGroups++;
    console.log(`\n---------------- Processing Group: ${key} (${docs.length} docs) ----------------`);

    // Choose primary document: prefer one with isSeededRecord not true, or with highest detailInOut count, or oldest
    docs.sort((a, b) => {
      // Priority 1: non-seeded over seeded
      if (!a.isSeededRecord && b.isSeededRecord) return -1;
      if (a.isSeededRecord && !b.isSeededRecord) return 1;
      // Priority 2: more details
      const aCount = a.detailInOut?.length || 0;
      const bCount = b.detailInOut?.length || 0;
      if (bCount !== aCount) return bCount - aCount;
      // Priority 3: older createdAt
      const aDate = new Date(a.createdAt || 0).getTime();
      const bDate = new Date(b.createdAt || 0).getTime();
      return aDate - bDate;
    });

    const primaryDoc = docs[0];
    const duplicateDocs = docs.slice(1);

    console.log(`  -> Primary Doc ID: ${primaryDoc._id} (initial details: ${primaryDoc.detailInOut?.length || 0})`);
    console.log(`  -> Duplicate IDs to delete: ${duplicateDocs.map(d => d._id).join(', ')}`);

    // Collect all detailInOut items
    const combinedDetails = [];
    const seenSet = new Set();

    function getDetailKey(d) {
      const plate = (d.vehicle?.plate || d.licensePlate || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      const inTime = d.timeIn ? new Date(d.timeIn).toISOString() : '';
      const outTime = d.timeOut ? new Date(d.timeOut).toISOString() : 'NULL';
      const ref = d.ref || '';
      return `${plate}_${inTime}_${outTime}_${ref}`;
    }

    for (const doc of docs) {
      if (!Array.isArray(doc.detailInOut)) continue;
      for (const item of doc.detailInOut) {
        const itemKey = getDetailKey(item);
        if (!seenSet.has(itemKey)) {
          seenSet.add(itemKey);
          combinedDetails.push(item);
        } else {
          console.log(`    [Dedup] Skipping duplicate detail: ${item.vehicle?.plate} at ${item.timeIn}`);
        }
      }
    }

    // Sort combined details chronologically by timeIn
    combinedDetails.sort((a, b) => {
      const aTime = new Date(a.timeIn || 0).getTime();
      const bTime = new Date(b.timeIn || 0).getTime();
      return aTime - bTime;
    });

    console.log(`  -> Combined & Deduplicated details count: ${combinedDetails.length}`);

    if (!dryRun) {
      // Find latest timeOut or timeIn for updatedAt
      let latestTime = primaryDoc.updatedAt || new Date();
      for (const d of combinedDetails) {
        const t = new Date(d.timeOut || d.timeIn || 0);
        if (t > latestTime) latestTime = t;
      }

      // Update primary doc
      await db.collection('historyInOut').updateOne(
        { _id: primaryDoc._id },
        {
          $set: {
            detailInOut: combinedDetails,
            updatedAt: latestTime
          }
        }
      );

      // Delete duplicate docs
      const idsToDelete = duplicateDocs.map(d => d._id);
      const delResult = await db.collection('historyInOut').deleteMany({
        _id: { $in: idsToDelete }
      });
      totalDeletedDocs += delResult.deletedCount;
      console.log(`  -> Successfully updated ${primaryDoc._id} and deleted ${delResult.deletedCount} docs.`);
    } else {
      totalDeletedDocs += duplicateDocs.length;
    }
  }

  console.log(`\n================ Summary ================`);
  console.log(`Total groups consolidated: ${totalMergedGroups}`);
  console.log(`Total redundant documents ${dryRun ? 'to delete' : 'deleted'}: ${totalDeletedDocs}`);
  console.log(`Remaining documents in collection: ${all.length - totalDeletedDocs}`);

  await mongoose.disconnect();
}

const isDryRun = process.argv.includes('--apply') ? false : true;
consolidateHistory(isDryRun).catch(console.error);

