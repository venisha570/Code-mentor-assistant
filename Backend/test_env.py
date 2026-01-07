import os
from dotenv import load_dotenv
from pathlib import Path

print("🔍 Testing .env file loading...\n")

# Check .env file location
env_path = Path(__file__).parent / '.env'
print(f"📍 Looking for .env at: {env_path}")
print(f"✅ .env exists? {env_path.exists()}\n")

if env_path.exists():
    print("📄 .env file contents:")
    print("-" * 50)
    with open(env_path, 'r') as f:
        content = f.read()
        print(content)
    print("-" * 50)
    print()

# Load environment variables
print("📡 Loading environment variables...")
load_dotenv()

# Check all relevant variables
vars_to_check = ['MONGO_URL', 'MONGODB_URL', 'OLLAMA_URL', 'OLLAMA_MODEL']

print("\n🔑 Environment Variables:")
print("-" * 50)
for var in vars_to_check:
    value = os.getenv(var)
    if value:
        # Show first 50 chars for security
        display_value = value[:50] + "..." if len(value) > 50 else value
        print(f"✅ {var}: {display_value}")
    else:
        print(f"❌ {var}: Not found")
print("-" * 50)

# Check if pymongo/motor is installed
print("\n📦 Checking packages:")
try:
    import motor
    print(f"✅ motor installed: {motor.__version__}")
except ImportError:
    print("❌ motor not installed")

try:
    import pymongo
    print(f"✅ pymongo installed: {pymongo.__version__}")
except ImportError:
    print("❌ pymongo not installed")