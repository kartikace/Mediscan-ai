import asyncio

class RequestQueue:
    def __init__(self, max_concurrent=5):
        self.semaphore = asyncio.Semaphore(max_concurrent)
    
    async def process(self, func, *args, **kwargs):
        async with self.semaphore:
            return await func(*args, **kwargs)

ai_queue = RequestQueue(max_concurrent=3)
