# Setup script for Duka-list Chrome Extension

Write-Host "Setting up Duka-list Chrome Extension..." -ForegroundColor Green

# Create directory structure
$folders = @(
    "src/popup",
    "src/content", 
    "src/background",
    "src/utils",
    "src/types",
    "public/icons"
)

foreach ($folder in $folders) {
    New-Item -ItemType Directory -Force -Path $folder
    Write-Host "Created folder: $folder" -ForegroundColor Yellow
}

# Initialize package.json
npm init -y

# Install dependencies
Write-Host "Installing dependencies..." -ForegroundColor Green

# Production dependencies
npm install react react-dom @types/react @types/react-dom typescript

# Development dependencies  
npm install --save-dev @types/chrome webpack webpack-cli ts-loader css-loader html-webpack-plugin

Write-Host "Setup complete! Now add the code files from the previous response." -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Add all the code files to their respective folders"
Write-Host "2. Run: npm run build"
Write-Host "3. Load the extension in Chrome via chrome://extensions/"