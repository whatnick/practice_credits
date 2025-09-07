#!/bin/bash

echo "🎮 Setting up Practice Credits - Minecraft Edition!"

# Initialize basic create-react-app
echo "📦 Creating React app..."
cd packages/frontend
npx create-react-app . --template typescript --use-npm
cd ../..

echo "✅ Frontend setup complete!"
echo "📝 Next steps:"
echo "1. Copy the custom files we created into the React app"
echo "2. Install additional dependencies"
echo "3. Start the development server"

echo "🏗️  To start development:"
echo "cd packages/frontend"
echo "npm start"
