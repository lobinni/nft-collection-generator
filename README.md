# NFT Collection Generator 🎨

A powerful, memory-efficient NFT collection generator built with Node.js. Generate thousands of unique NFTs with customizable traits, automatic rarity distribution, and comprehensive metadata output.

## ✨ Features

- **Memory Efficient**: Processes large collections (6000+) without crashes
- **Flexible Rarity System**: Control trait rarity with simple filename numbering (#1 = rare, #10 = common)
- **Multiple Layer Configurations**: Different trait combinations for different edition ranges
- **Automatic CSV Export**: Get a complete spreadsheet of all NFTs and their traits
- **DNA Uniqueness**: Ensures every NFT is unique with hash-based verification
- **Batch Processing**: Smart memory management with garbage collection
- **Progress Tracking**: Real-time generation progress and statistics

## 📋 Prerequisites

- **Node.js** (v14 or higher)
- **npm** or **yarn**
- Basic knowledge of terminal/command line

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/xPuzzler/nft-collection-generator.git
cd nft-collection-generator
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Your Layers

Create a `layers` folder with subfolders for each trait:

```
layers/
├── Background/
│   ├── Blue#1.png
│   ├── Red#5.png
│   └── Gold#10.png
├── Skin/
│   ├── Alien#2.png
│   └── Human#8.png
├── Eyes/
├── Hair/
├── Mouth/
└── Clothes/
```

**Naming Convention**: `TraitName#RarityNumber.png`
- `#1` = Most rare (1% appearance)
- `#10` = Common (10% appearance)
- You can use any number (e.g., `#50` for 50% appearance)

### 4. Configure Your Collection

Edit `index.js` and update:

```javascript
const CONFIG = {
  totalEditions: 6666,        // Your collection size
  metadata: {
    name: "Your NFT Name #",
    description: "Your description",
    external_url: "https://yourwebsite.com",
    baseUri: "ipfs://YOUR_CID_HERE"
  }
};
```

Configure trait combinations:

```javascript
const LAYER_CONFIGS = [
  {
    growEditionSizeTo: 1000,
    layersOrder: [
      { name: "Background" },
      { name: "Skin" },
      { name: "Eyes" },
      { name: "Hair" },
    ],
  },
  {
    growEditionSizeTo: 2000,
    layersOrder: [
      { name: "Background" },
      { name: "Skin" },
      { name: "Eyes" },
      { name: "Clothes" },
    ],
  },
  // Add more configurations...
];
```

### 5. Generate Your Collection

```bash
npm start
```

## 📂 Output

After generation, you'll have:

```
output/              # NFT images (1.png, 2.png, ...)
metadata/
├── 1.json          # Individual metadata files
├── 2.json
├── ...
└── collection.csv  # Complete collection spreadsheet
```

## 🛠 Available Commands

| Command | Description |
|---------|-------------|
| `npm start` | Generate complete NFT collection |
| `npm run generate-csv` | Create CSV from existing metadata |
| `npm run verify-csv` | Check CSV for completeness and errors |

## 📊 Understanding Rarity

The generator uses weighted random selection:

- **File**: `Diamond#1.png` → **Weight**: 1 → **~1% appearance**
- **File**: `Gold#5.png` → **Weight**: 5 → **~5% appearance**
- **File**: `Silver#10.png` → **Weight**: 10 → **~10% appearance**
- **File**: `Common#50.png` → **Weight**: 50 → **~50% appearance**

### Example Distribution

If you have 3 traits:
- `Legendary#1.png` (weight 1)
- `Rare#5.png` (weight 5)
- `Common#10.png` (weight 10)

**Total weight**: 1 + 5 + 10 = 16

**Probabilities**:
- Legendary: 1/16 = 6.25%
- Rare: 5/16 = 31.25%
- Common: 10/16 = 62.5%

## ⚙️ Configuration Options

### Image Settings

```javascript
format: {
  width: 1024,      // Output image width
  height: 1024,     // Output image height
  smoothing: false  // Image smoothing (false = pixel-perfect)
}
```

### Memory Settings

```javascript
batchSize: 100,  // Process in batches (lower = less memory)
```

Adjust in `package.json`:
```json
"start": "node --expose-gc --max-old-space-size=8192 index.js"
```

## 🐛 Troubleshooting

### Memory Issues / Crashes

**Problem**: `zsh: killed` or out of memory errors

**Solutions**:
1. Reduce batch size: `batchSize: 50`
2. Increase memory allocation: Change `8192` to `12288` in package.json
3. Optimize PNG files before generation
4. Generate in smaller batches (e.g., 1000 at a time)

### Not Enough Unique Combinations

**Problem**: Can't generate requested number of NFTs

**Solutions**:
1. Add more trait variations
2. Reduce collection size
3. Check layer configurations allow enough combinations

**Formula**: Max combinations = (traits in folder 1) × (traits in folder 2) × ...

### Missing Traits in CSV

**Problem**: Some traits don't appear in CSV

**Solutions**:
1. Run `npm run generate-csv` to regenerate from metadata
2. Check trait names match folder names exactly (case-sensitive)
3. Verify metadata JSON files have correct `attributes` array

### Generation is Slow

**Solutions**:
1. Optimize/compress source PNG files
2. Use lower resolution source images if possible
3. Close other applications to free up memory
4. Expected speed: ~10-20 NFTs per second

## 📝 CSV Output Format

The CSV includes all traits with proper columns:

| Edition | Name | DNA | Background | Skin | Eyes | Hair | Mouth | Clothes |
|---------|------|-----|------------|------|------|------|-------|---------|
| 1 | NFT #1 | abc123... | Blue | Alien | Laser | Mohawk | Smile | Hoodie |
| 2 | NFT #2 | def456... | Red | Human | Normal | | | Suit |

Empty cells indicate the trait wasn't used for that specific NFT.

## 🎯 Best Practices

1. **Test First**: Generate 10 NFTs first to verify everything works
2. **Backup Layers**: Keep original layer files backed up
3. **Optimize Images**: Compress PNGs before generation
4. **Check Combinations**: Ensure enough trait variations
5. **Verify Output**: Use `npm run verify-csv` to check results
6. **Version Control**: Commit your layer configurations

## 📦 Project Structure

```
nft-collection-generator/
├── index.js                      # Main generator
├── generate-csv-from-metadata.js # CSV regeneration tool
├── verify-csv.js                 # CSV verification tool
├── package.json                  # Dependencies
├── layers/                       # Your trait images (not in repo)
│   ├── Background/
│   ├── Skin/
│   └── ...
├── output/                       # Generated images (gitignored)
└── metadata/                     # Generated metadata (gitignored)
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License - feel free to use this for your projects!

## 🙏 Acknowledgments

Built with:
- [node-canvas](https://github.com/Automattic/node-canvas) - Image processing
- Node.js crypto module - DNA hash generation

## 💡 Tips & Tricks

### Creating Trait Variations
- Use design software (Photoshop, Figma, Procreate) to create variations
- Maintain consistent dimensions (1024x1024 recommended)
- Export as PNG with transparency
- Name files with proper rarity numbers

### Calculating Total Combinations
```
Example:
- 5 Backgrounds × 4 Skin types × 8 Eyes × 6 Hair × 5 Mouth × 7 Clothes
= 33,600 possible combinations
```

### Rarity Strategy
- **Ultra Rare** (0.5-1%): Special one-of-a-kind traits
- **Rare** (5-10%): Premium traits
- **Common** (20-40%): Standard traits
- **Very Common** (50%+): Base traits

## 📞 Support

Having issues? 
1. Check the [Troubleshooting](#-troubleshooting) section
2. Review your configuration
3. Open an issue on GitHub

## 🗺 Roadmap

- [ ] Add support for animated GIFs
- [ ] Web-based configuration interface
- [ ] Rarity score calculator
- [ ] Trait preview generator
- [ ] OpenSea metadata format
- [ ] Solana metadata support

---

**Made with ❤️ for the NFT community**
