import os
import httpx
from typing import List
from dotenv import load_dotenv

load_dotenv()

# We use the NVIDIA API Key provided by the user or from env
NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
NVIDIA_EMBEDDINGS_URL = "https://integrate.api.nvidia.com/v1/embeddings"
NVIDIA_EMBEDDINGS_MODEL = "nvidia/nv-embedqa-e5-v5"

async def get_embeddings(texts: List[str], input_type: str = "query") -> List[List[float]]:
    """
    Generate embeddings for a list of texts using NVIDIA NIM API.
    input_type: 'query' for search queries, 'passage' for document chunks.
    """
    if not NVIDIA_API_KEY:
        raise Exception("NVIDIA_API_KEY is not set.")
    
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json"
    }
    
    payload = {
        "input": texts,
        "model": NVIDIA_EMBEDDINGS_MODEL,
        "input_type": input_type,
        "encoding_format": "float",
        "truncate": "END"
    }
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(NVIDIA_EMBEDDINGS_URL, headers=headers, json=payload)
        
        if response.status_code != 200:
            raise Exception(f"Failed to generate embeddings: {response.text}")
            
        data = response.json()
        
        # Ensure we return the embeddings in the same order as the input
        # API returns: {"data": [{"embedding": [...], "index": 0}, ...]}
        sorted_data = sorted(data["data"], key=lambda x: x["index"])
        embeddings = [item["embedding"] for item in sorted_data]
        
        return embeddings

async def get_embedding(text: str, input_type: str = "query") -> List[float]:
    """
    Helper function to get a single embedding.
    """
    embeddings = await get_embeddings([text], input_type=input_type)
    return embeddings[0]
