const fs = require('fs');
const path = require('path');

// Create simple SVG placeholders for demo screenshots
function createPlaceholderSVG(title, description, color) {
  return `
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#f8fafc;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#e2e8f0;stop-opacity:1" />
        </linearGradient>
      </defs>

      <!-- Background -->
      <rect width="800" height="600" fill="url(#bg)" />

      <!-- Main card -->
      <rect x="50" y="100" width="700" height="400" rx="8" fill="white" stroke="#e2e8f0" stroke-width="2"/>

      <!-- Header bar -->
      <rect x="50" y="100" width="700" height="60" rx="8" fill="${color}" />
      <rect x="50" y="140" width="700" height="20" fill="${color}" />

      <!-- Content areas -->
      <rect x="80" y="180" width="640" height="40" rx="4" fill="#f1f5f9" />
      <rect x="80" y="240" width="480" height="20" rx="4" fill="#e2e8f0" />
      <rect x="80" y="270" width="520" height="20" rx="4" fill="#e2e8f0" />
      <rect x="80" y="300" width="460" height="20" rx="4" fill="#e2e8f0" />

      <!-- Side panel -->
      <rect x="590" y="180" width="130" height="280" rx="4" fill="#f8fafc" stroke="#e2e8f0" />

      <!-- Buttons -->
      <rect x="80" y="350" width="120" height="40" rx="6" fill="${color}" />
      <rect x="220" y="350" width="120" height="40" rx="6" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="2" />

      <!-- Footer -->
      <rect x="80" y="420" width="640" height="60" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1" />

      <!-- Title and Description -->
      <text x="400" y="40" font-family="Arial, sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#1e293b">
        ${title}
      </text>
      <text x="400" y="70" font-family="Arial, sans-serif" font-size="16" text-anchor="middle" fill="#64748b">
        ${description}
      </text>

      <!-- UI elements labels -->
      <text x="140" y="130" font-family="Arial, sans-serif" font-size="14" font-weight="600" fill="white">AI Executive Assistant</text>
      <text x="140" y="205" font-family="Arial, sans-serif" font-size="12" fill="#475569">Content area</text>
      <text x="140" y="375" font-family="Arial, sans-serif" font-size="12" fill="white">Primary Action</text>
      <text x="280" y="375" font-family="Arial, sans-serif" font-size="12" fill="#475569">Secondary Action</text>

      <!-- Decorative elements -->
      <circle cx="720" cy="130" r="15" fill="white" opacity="0.3"/>
      <circle cx="80" cy="450" r="25" fill="${color}" opacity="0.1"/>
      <circle cx="720" cy="470" r="20" fill="${color}" opacity="0.1"/>
    </svg>
  `;
}

const placeholders = [
  {
    filename: 'screenshot-upload.png',
    title: 'Document Upload',
    description: 'Upload and organize your business documents',
    color: '#3b82f6'
  },
  {
    filename: 'screenshot-chat.png',
    title: 'AI Chat Interface',
    description: 'Get strategic recommendations from your AI assistant',
    color: '#10b981'
  },
  {
    filename: 'screenshot-citations.png',
    title: 'Verifiable Citations',
    description: 'All recommendations backed by your actual documents',
    color: '#f59e0b'
  }
];

// For now, we'll create SVG files as placeholders since we can't generate PNGs without additional dependencies
// In a real implementation, you would use a library like sharp or puppeteer to generate PNGs
placeholders.forEach(placeholder => {
  const svg = createPlaceholderSVG(placeholder.title, placeholder.description, placeholder.color);
  const svgPath = path.join(__dirname, placeholder.filename.replace('.png', '.svg'));

  fs.writeFileSync(svgPath, svg);
  console.log(`Created placeholder: ${svgPath}`);

  // Also create a simple PNG reference file that explains what this is
  const readMePath = path.join(__dirname, 'README.md');
  const readMeContent = `
# Demo Screenshots Placeholders

This directory contains placeholder images for the demo section.

## Files Created:
${placeholders.map(p => `- ${p.filename} (use ${p.filename.replace('.png', '.svg')} as placeholder)`).join('\n')}

## Next Steps:
Replace these SVG placeholders with actual product screenshots:
1. Take screenshots of the actual application
2. Optimize them for web (target < 200KB each)
3. Save as PNG files with the specified dimensions (800x600)
4. Update the component if dimensions change

## Current Placeholders:
${placeholders.map(p => `- **${p.title}**: ${p.description}`).join('\n')}
`;

  fs.writeFileSync(readMePath, readMeContent);
  console.log('Created README.md with instructions');
});

console.log('Placeholder generation complete!');