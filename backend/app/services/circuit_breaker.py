import time

class CircuitBreaker:
    def __init__(self, failure_threshold=5, timeout=60):
        self.failures = 0
        self.threshold = failure_threshold
        self.timeout = timeout
        self.last_failure = None
        self.state = "CLOSED"  # CLOSED/OPEN
    
    async def call(self, func, *args, **kwargs):
        # Circuit OPEN = API down
        if self.state == "OPEN":
            if time.time() - self.last_failure > self.timeout:
                self.state = "CLOSED"
                self.failures = 0
            else:
                # Return fallback
                return self.fallback_response()
        
        try:
            result = await func(*args, **kwargs)
            self.failures = 0
            return result
            
        except Exception as e:
            self.failures += 1
            self.last_failure = time.time()
            
            if self.failures >= self.threshold:
                self.state = "OPEN"
                print("Circuit OPEN - AI API down!")
            raise e
    
    def fallback_response(self):
        return {
            "message": "AI temporarily busy. Please try in 1 minute.",
            "fallback": True,
            "emergency": "Call 108 for emergencies"
        }

circuit_breaker = CircuitBreaker()
