const fs = require('fs');
const path = require('path');

// ==================== CONFIGURATION ====================
const CONFIG = {
  metadataDir: './metadata',
  outputCsv: './metadata/collection.csv',
  includeDescription: false, // Set to true if you want description column
  includeImageUrl: false,    // Set to true if you want image URL column
  includeDNA: true,          // Include DNA hash
};

// ==================== CSV FUNCTIONS ====================
function escapeCSV(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Escape quotes and commas
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getAllTraitTypes(metadataFiles) {
  console.log('🔍 Analyzing all metadata files for traits...\n');
  
  const traitTypes = new Set();
  const traitCounts = {};
  
  // Scan ALL files to find every possible trait
  metadataFiles.forEach((file, index) => {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const metadata = JSON.parse(content);
      
      if (metadata.attributes && Array.isArray(metadata.attributes)) {
        metadata.attributes.forEach(attr => {
          if (attr.trait_type) {
            traitTypes.add(attr.trait_type);
            traitCounts[attr.trait_type] = (traitCounts[attr.trait_type] || 0) + 1;
          }
        });
      }
      
      // Progress indicator for large collections
      if ((index + 1) % 1000 === 0) {
        console.log(`   Scanned ${index + 1} / ${metadataFiles.length} files...`);
      }
      
    } catch (err) {
      console.error(`   ⚠️  Error reading ${path.basename(file)}:`, err.message);
    }
  });
  
  console.log(`\n✓ Found ${traitTypes.size} unique trait types:\n`);
  
  // Sort traits alphabetically for consistent column order
  const sortedTraits = Array.from(traitTypes).sort();
  
  // Display all found traits with their occurrence count
  sortedTraits.forEach(trait => {
    console.log(`   • ${trait}: appears in ${traitCounts[trait]} NFTs`);
  });
  
  // Build headers array
  const headers = ['Edition', 'Name'];
  
  if (CONFIG.includeDNA) {
    headers.push('DNA');
  }
  
  // Add all trait columns
  headers.push(...sortedTraits);
  
  if (CONFIG.includeDescription) {
    headers.push('Description');
  }
  if (CONFIG.includeImageUrl) {
    headers.push('Image URL');
  }
  
  return { headers, traitTypes: sortedTraits };
}

function extractDNA(metadata) {
  // Try to extract DNA from different possible locations
  if (metadata.dna) return metadata.dna;
  if (metadata.DNA) return metadata.DNA;
  if (metadata.attributes) {
    const dnaAttr = metadata.attributes.find(a => 
      a.trait_type === 'DNA' || a.trait_type === 'dna'
    );
    if (dnaAttr) return dnaAttr.value;
  }
  return '';
}

function convertMetadataToCSV() {
  console.log('🔄 Converting Metadata to CSV...\n');
  console.log('═'.repeat(70));
  console.log('\n');
  
  // Check if metadata directory exists
  if (!fs.existsSync(CONFIG.metadataDir)) {
    console.error(`❌ Metadata directory not found: ${CONFIG.metadataDir}`);
    console.log('\n💡 Make sure your metadata folder path is correct.');
    process.exit(1);
  }
  
  // Get all JSON files and sort them numerically
  const files = fs.readdirSync(CONFIG.metadataDir)
    .filter(file => file.endsWith('.json'))
    .map(file => {
      const fullPath = path.join(CONFIG.metadataDir, file);
      const num = parseInt(path.basename(file, '.json'));
      return { path: fullPath, num: num };
    })
    .filter(f => !isNaN(f.num)) // Only keep files with numeric names
    .sort((a, b) => a.num - b.num)
    .map(f => f.path);
  
  if (files.length === 0) {
    console.error('❌ No JSON metadata files found!');
    console.log('\n💡 Make sure you have generated your NFTs first.');
    process.exit(1);
  }
  
  console.log(`📁 Found ${files.length} metadata files\n`);
  
  // Scan all files to get complete trait list
  const { headers, traitTypes } = getAllTraitTypes(files);
  
  console.log(`\n📊 CSV will have ${headers.length} columns\n`);
  console.log('═'.repeat(70));
  console.log('\n');
  
  // Create CSV header
  let csvContent = headers.map(h => escapeCSV(h)).join(',') + '\n';
  
  // Process each metadata file
  console.log('📝 Writing CSV rows...\n');
  let processedCount = 0;
  let errorCount = 0;
  
  files.forEach(file => {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const metadata = JSON.parse(content);
      
      // Extract edition number from filename
      const edition = parseInt(path.basename(file, '.json'));
      
      if (isNaN(edition)) {
        console.warn(`   ⚠️  Skipping file with non-numeric name: ${path.basename(file)}`);
        return;
      }
      
      // Create trait map - start with base fields
      const traitMap = {
        'Edition': edition,
        'Name': metadata.name || `#${edition}`
      };
      
      if (CONFIG.includeDNA) {
        traitMap['DNA'] = extractDNA(metadata);
      }
      
      // Initialize all trait types as empty
      traitTypes.forEach(traitType => {
        traitMap[traitType] = '';
      });
      
      // Fill in actual trait values from metadata
      if (metadata.attributes && Array.isArray(metadata.attributes)) {
        metadata.attributes.forEach(attr => {
          if (attr.trait_type && attr.trait_type !== 'DNA' && attr.trait_type !== 'dna') {
            // Use the actual value from metadata
            traitMap[attr.trait_type] = attr.value || '';
          }
        });
      }
      
      if (CONFIG.includeDescription) {
        traitMap['Description'] = metadata.description || '';
      }
      
      if (CONFIG.includeImageUrl) {
        traitMap['Image URL'] = metadata.image || '';
      }
      
      // Build CSV row based on headers order
      const row = headers.map(header => {
        const value = traitMap[header];
        return escapeCSV(value !== undefined ? value : '');
      }).join(',') + '\n';
      
      csvContent += row;
      processedCount++;
      
      // Progress indicator
      if (processedCount % 500 === 0) {
        console.log(`   ✓ Processed ${processedCount} / ${files.length}`);
      }
      
    } catch (err) {
      errorCount++;
      console.error(`   ❌ Error processing ${path.basename(file)}:`, err.message);
    }
  });
  
  // Write CSV file
  console.log('\n💾 Writing CSV file...');
  fs.writeFileSync(CONFIG.outputCsv, csvContent);
  
  // Final summary
  console.log('\n' + '═'.repeat(70));
  console.log('\n🎉 CSV Generation Complete!\n');
  console.log(`📊 Statistics:`);
  console.log(`   • Total Files Scanned: ${files.length}`);
  console.log(`   • Successfully Processed: ${processedCount}`);
  console.log(`   • Errors: ${errorCount}`);
  console.log(`   • Total Columns: ${headers.length}`);
  console.log(`   • Trait Columns: ${traitTypes.length}`);
  console.log(`\n📂 Output File:`);
  console.log(`   ${CONFIG.outputCsv}`);
  console.log(`\n💡 Tip: Open the CSV in Excel or Google Sheets to verify all traits!\n`);
  
  // Show which traits were found
  console.log('✅ Traits included in CSV:');
  traitTypes.forEach(trait => {
    console.log(`   • ${trait}`);
  });
  console.log('\n');
}

// ==================== RUN ====================
try {
  convertMetadataToCSV();
} catch (err) {
  console.error('\n❌ Fatal Error:', err.message);
  console.error(err.stack);
  process.exit(1);
}