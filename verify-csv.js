const fs = require('fs');
const path = require('path');

// ==================== CONFIGURATION ====================
const CONFIG = {
  csvPath: './metadata/collection.csv',
  metadataDir: './metadata',
  expectedTraits: ['Background', 'Type', 'Clothes', 'Eyes', 'Head', 'Mouth', 'Eyewear', 'Mask']
};

// ==================== VERIFICATION ====================

function parseCSV(filepath) {
  const content = fs.readFileSync(filepath, 'utf8');
  const lines = content.split('\n').filter(line => line.trim());
  
  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }
  
  const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
  const rows = lines.slice(1).map(line => {
    // Simple CSV parsing (handles basic cases)
    const values = line.split(',').map(v => v.replace(/^"|"$/g, '').trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    return row;
  });
  
  return { headers, rows };
}

function verifyCSV() {
  console.log('🔍 Verifying CSV File...\n');
  console.log('═'.repeat(70));
  console.log('\n');
  
  // Check if CSV exists
  if (!fs.existsSync(CONFIG.csvPath)) {
    console.error(`❌ CSV file not found: ${CONFIG.csvPath}`);
    console.log('\n💡 Run "npm run generate-csv" to create the CSV file.');
    process.exit(1);
  }
  
  // Parse CSV
  console.log('📊 Parsing CSV file...\n');
  const { headers, rows } = parseCSV(CONFIG.csvPath);
  
  console.log(`✅ CSV loaded successfully`);
  console.log(`   • Total rows: ${rows.length}`);
  console.log(`   • Total columns: ${headers.length}\n`);
  
  // Display all headers
  console.log('📋 CSV Columns:');
  headers.forEach((header, index) => {
    console.log(`   ${(index + 1).toString().padStart(2)}. ${header}`);
  });
  console.log('\n');
  
  // Check for expected traits
  console.log('🔍 Checking for Expected Traits:\n');
  
  const missingTraits = [];
  const foundTraits = [];
  
  CONFIG.expectedTraits.forEach(trait => {
    if (headers.includes(trait)) {
      foundTraits.push(trait);
      console.log(`   ✅ ${trait}`);
    } else {
      missingTraits.push(trait);
      console.log(`   ❌ ${trait} - MISSING`);
    }
  });
  
  console.log('\n');
  
  // Count non-empty values for each trait
  console.log('📊 Trait Usage Statistics:\n');
  
  const traitColumns = headers.filter(h => 
    !['Edition', 'Name', 'DNA', 'Description', 'Image URL'].includes(h)
  );
  
  traitColumns.forEach(trait => {
    const count = rows.filter(row => row[trait] && row[trait].trim() !== '').length;
    const percentage = ((count / rows.length) * 100).toFixed(1);
    console.log(`   ${trait.padEnd(15)} : ${count.toString().padStart(4)} / ${rows.length} (${percentage}%)`);
  });
  
  console.log('\n');
  
  // Sample first 3 rows
  console.log('📋 Sample Data (First 3 NFTs):\n');
  
  rows.slice(0, 3).forEach(row => {
    console.log(`   NFT #${row.Edition}:`);
    traitColumns.forEach(trait => {
      const value = row[trait] || '(none)';
      console.log(`      ${trait}: ${value}`);
    });
    console.log('');
  });
  
  // Final summary
  console.log('═'.repeat(70));
  console.log('\n📊 Verification Summary:\n');
  
  if (missingTraits.length === 0) {
    console.log('✅ All expected traits are present in the CSV!\n');
  } else {
    console.log(`⚠️  Missing traits: ${missingTraits.join(', ')}\n`);
    console.log('💡 Possible reasons:');
    console.log('   • These traits were not used in any NFTs');
    console.log('   • Layer folders are named differently');
    console.log('   • Metadata was not generated correctly\n');
  }
  
  // Check for duplicate editions
  const editions = rows.map(r => r.Edition);
  const duplicates = editions.filter((e, i) => editions.indexOf(e) !== i);
  
  if (duplicates.length > 0) {
    console.log(`⚠️  Found ${duplicates.length} duplicate edition numbers!\n`);
  } else {
    console.log(`✅ No duplicate editions found\n`);
  }
  
  // Check metadata consistency
  console.log('🔍 Checking metadata files consistency...\n');
  
  let metadataCount = 0;
  if (fs.existsSync(CONFIG.metadataDir)) {
    metadataCount = fs.readdirSync(CONFIG.metadataDir)
      .filter(f => f.endsWith('.json')).length;
  }
  
  console.log(`   CSV rows: ${rows.length}`);
  console.log(`   JSON files: ${metadataCount}`);
  
  if (rows.length === metadataCount) {
    console.log(`   ✅ Counts match!\n`);
  } else {
    console.log(`   ⚠️  Counts don't match - CSV may be incomplete\n`);
  }
  
  console.log('═'.repeat(70));
  console.log('\n✨ Verification complete!\n');
}

// ==================== RUN ====================
try {
  verifyCSV();
} catch (err) {
  console.error('\n❌ Error:', err.message);
  console.error(err.stack);
  process.exit(1);
}