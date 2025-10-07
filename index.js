const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');
const crypto = require('crypto');
const { Writable } = require('stream');

// ==================== CONFIGURATION ====================
const CONFIG = {
  outputDir: './output',
  layersDir: './layers',
  metadataDir: './metadata',
  csvPath: './metadata/collection.csv',
  imageSize: 1024,
  totalEditions: 6666,
  batchSize: 100, // Process in batches to avoid memory issues
  format: {
    width: 1024,
    height: 1024,
    smoothing: false
  },
  metadata: {
    name: "Your Collection Name #",
    description: "Description..",
    external_url: " ",
    baseUri: "ipfs://YOUR_CID_HERE"
  }
};

// ==================== LAYER CONFIGURATIONS ====================

const LAYER_CONFIGS = [
  {
  growEditionSizeTo: 1,
  layersOrder: [
    { name: "Background" },
    { name: "Skin" },
    { name: "Eyes" },
    { name: "Hair" },
    { name: "Mouth" },
    { name: "Clothes" },
  ],
},
{
  growEditionSizeTo: 2,
  layersOrder: [
    { name: "Background" },
    { name: "Skin" },
    { name: "Eyes" },
    { name: "Hair" },
    { name: "Mouth" },
    { name: "Clothes" },
  ],
},
];


// ==================== CSV FUNCTIONS ====================
class CSVWriter {
  constructor(filepath) {
    this.filepath = filepath;
    this.allTraitTypes = new Set();
    this.rows = [];
    this.initialized = false;
  }

  collectTraitTypes(attributes) {
    attributes.forEach(attr => {
      if (attr.trait_type) {
        this.allTraitTypes.add(attr.trait_type);
      }
    });
  }

  storeRow(edition, name, dna, attributes) {
    this.collectTraitTypes(attributes);
    
    this.rows.push({
      edition,
      name,
      dna,
      attributes
    });
  }

  writeAll() {
    const traitTypes = Array.from(this.allTraitTypes).sort();
    
    const headers = ['Edition', 'Name', 'DNA', ...traitTypes];
    
    let csvContent = headers.map(h => this.escapeCSV(h)).join(',') + '\n';

    this.rows.forEach(rowData => {
      const traitMap = {
        'Edition': rowData.edition,
        'Name': rowData.name,
        'DNA': rowData.dna
      };
      
      traitTypes.forEach(type => {
        traitMap[type] = '';
      });
      
      rowData.attributes.forEach(attr => {
        if (attr.trait_type) {
          traitMap[attr.trait_type] = attr.value;
        }
      });
      
      const row = headers.map(header => {
        return this.escapeCSV(traitMap[header] || '');
      }).join(',') + '\n';
      
      csvContent += row;
    });
    
    fs.writeFileSync(this.filepath, csvContent);
    
    console.log(`\n📊 CSV Details:`);
    console.log(`   Total Traits Found: ${traitTypes.length}`);
    console.log(`   Traits: ${traitTypes.join(', ')}`);
  }

  escapeCSV(value) {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }
}

// ==================== UTILITY FUNCTIONS ====================
function createDirectories() {
  [CONFIG.outputDir, CONFIG.metadataDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

function parseRarity(filename) {
  const match = filename.match(/#(\d+)\.(png|jpg|jpeg)$/i);
  return match ? parseInt(match[1]) : 1;
}

function loadLayerFiles(layerName) {
  const layerPath = path.join(CONFIG.layersDir, layerName);
  
  if (!fs.existsSync(layerPath)) {
    console.warn(`⚠️  Layer folder not found: ${layerPath}`);
    return [];
  }

  const files = fs.readdirSync(layerPath)
    .filter(file => /\.(png|jpg|jpeg)$/i.test(file));

  return files.map(file => {
    const rarity = parseRarity(file);
    const cleanName = file.replace(/#\d+\.(png|jpg|jpeg)$/i, '');
    
    return {
      name: cleanName,
      path: path.join(layerPath, file),
      rarity: rarity,
      weight: rarity // #1 = weight 1 (rare), #10 = weight 10 (common)
    };
  });
}

function selectRandomElement(elements) {
  if (elements.length === 0) return null;
  
  const totalWeight = elements.reduce((sum, el) => sum + el.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const element of elements) {
    random -= element.weight;
    if (random <= 0) {
      return element;
    }
  }
  
  return elements[elements.length - 1];
}

function generateDNA(layersOrder, layersCache) {
  const dna = [];
  const attributes = [];
  
  for (const layer of layersOrder) {
    const elements = layersCache[layer.name];
    if (!elements || elements.length === 0) {
      continue;
    }
    
    const selected = selectRandomElement(elements);
    if (selected) {
      dna.push(selected.path);
      attributes.push({
        trait_type: layer.name,
        value: selected.name
      });
    }
  }
  
  return {
    dna: crypto.createHash('md5').update(dna.join('')).digest('hex'),
    layers: dna,
    attributes: attributes
  };
}

function isDNAUnique(dna, existingDNAs) {
  return !existingDNAs.has(dna);
}

async function createImage(layers) {
  const canvas = createCanvas(CONFIG.format.width, CONFIG.format.height);
  const ctx = canvas.getContext('2d');
  
  ctx.imageSmoothingEnabled = CONFIG.format.smoothing;
  
  for (const layerPath of layers) {
    try {
      const image = await loadImage(layerPath);
      ctx.drawImage(image, 0, 0, CONFIG.format.width, CONFIG.format.height);
    } catch (err) {
      console.error(`Error loading image ${layerPath}:`, err.message);
    }
  }
  
  return canvas.toBuffer('image/png');
}

function saveMetadata(edition, attributes) {
  const metadata = {
    name: `${CONFIG.metadata.name}${edition}`,
    description: CONFIG.metadata.description,
    external_url: CONFIG.metadata.external_url,
    image: `${CONFIG.metadata.baseUri}/${edition}.png`,
    edition: edition,
    attributes: attributes,
    compiler: "Custom NFT Generator v1.0"
  };
  
  const metadataPath = path.join(CONFIG.metadataDir, `${edition}.json`);
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
}

function getLayerConfigForEdition(edition) {
  for (let i = 0; i < LAYER_CONFIGS.length; i++) {
    if (edition <= LAYER_CONFIGS[i].growEditionSizeTo) {
      return LAYER_CONFIGS[i];
    }
  }
  return LAYER_CONFIGS[LAYER_CONFIGS.length - 1];
}

// ==================== MAIN GENERATION FUNCTION ====================
async function generateCollection() {
  console.log('🚀 Starting NFT Collection Generation...\n');
  
  createDirectories();
  
  const csvWriter = new CSVWriter(CONFIG.csvPath);
  console.log(`📊 CSV will be saved to: ${CONFIG.csvPath}\n`);
  
  console.log('📁 Loading layer files...');
  const layersCache = {};
  const allLayerNames = new Set();
  
  LAYER_CONFIGS.forEach(config => {
    config.layersOrder.forEach(layer => allLayerNames.add(layer.name));
  });
  
  for (const layerName of allLayerNames) {
    layersCache[layerName] = loadLayerFiles(layerName);
    console.log(`   ✓ ${layerName}: ${layersCache[layerName].length} variants`);
  }
  
  console.log('\n🎨 Generating NFTs...\n');
  
  const existingDNAs = new Set();
  let edition = 1;
  let attempts = 0;
  const maxAttempts = CONFIG.totalEditions * 10;
  
  while (edition <= CONFIG.totalEditions && attempts < maxAttempts) {
    attempts++;
    
    const layerConfig = getLayerConfigForEdition(edition);
    const { dna, layers, attributes } = generateDNA(layerConfig.layersOrder, layersCache);
    
    if (!isDNAUnique(dna, existingDNAs)) {
      continue; // Try again with different combination
    }
    
    existingDNAs.add(dna);
    
    try {
      const imageBuffer = await createImage(layers);
      const imagePath = path.join(CONFIG.outputDir, `${edition}.png`);
      fs.writeFileSync(imagePath, imageBuffer);
      
      const nftName = `${CONFIG.metadata.name}${edition}`;
      
      saveMetadata(edition, attributes);
      
      csvWriter.storeRow(edition, nftName, dna, attributes);

      if (edition % 100 === 0 || edition === 1) {
        console.log(`✓ Generated #${edition} / ${CONFIG.totalEditions}`);
      }
      
      edition++;
      
      if (edition % CONFIG.batchSize === 0) {
        if (global.gc) {
          global.gc();
        }
      }
      
    } catch (err) {
      console.error(`❌ Error generating edition ${edition}:`, err.message);
    }
  }
  
  if (edition <= CONFIG.totalEditions) {
    console.warn(`\n⚠️  Warning: Could only generate ${edition - 1} unique combinations out of ${CONFIG.totalEditions} requested.`);
    console.warn('Consider adding more trait variations or reducing collection size.');
  } else {
    console.log(`\n🎉 Successfully generated ${CONFIG.totalEditions} NFTs!`);
  }
  
  console.log('\n📊 Writing CSV file with all traits...');
  csvWriter.writeAll();
  
  console.log(`\n📊 Generation Stats:`);
  console.log(`   Images: ${CONFIG.outputDir}`);
  console.log(`   Metadata: ${CONFIG.metadataDir}`);
  console.log(`   CSV File: ${CONFIG.csvPath}`);
  console.log(`   Total Attempts: ${attempts}`);
  console.log(`   Success Rate: ${((edition - 1) / attempts * 100).toFixed(2)}%\n`);
}

// ==================== RUN ====================
generateCollection().catch(err => {
  console.error('Fatal Error:', err);
  process.exit(1);
});
