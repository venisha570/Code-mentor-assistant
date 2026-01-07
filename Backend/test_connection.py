import asyncio
from db import test_connection

async def main():
    success, message = await test_connection()
    if success:
        print(f"✅ {message}")
    else:
        print(f"❌ {message}")

if __name__ == "__main__":
    asyncio.run(main())