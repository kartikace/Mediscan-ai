from app.lib.supabase import supabase
from app.services.embeddings import get_embedding, get_embeddings

def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list:
    """
    Splits text into chunks of specified character length with overlap.
    """
    chunks = []
    start = 0
    text_len = len(text)
    
    while start < text_len:
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap
        
    return chunks

async def ingest_document(content: str, metadata: dict = None) -> int:
    """
    Chunks the document, generates embeddings, and inserts into Supabase.
    """
    if metadata is None:
        metadata = {}
        
    chunks = chunk_text(content)
    if not chunks:
        return 0
    
    # Get embeddings for all chunks in one batch
    embeddings = await get_embeddings(chunks, input_type="passage")
    
    # Insert records
    records = []
    for i, chunk in enumerate(chunks):
        chunk_meta = metadata.copy()
        chunk_meta["chunk_index"] = i
        
        records.append({
            "content": chunk,
            "metadata": chunk_meta,
            "embedding": embeddings[i]
        })
        
    if records:
        supabase.table("documents").insert(records).execute()
        
    return len(records)

async def search_similar_documents(query: str, match_threshold: float = 0.5, match_count: int = 5) -> list:
    """
    Embeds the user query and searches the database using the match_documents RPC.
    """
    query_embedding = await get_embedding(query, input_type="query")
    
    # Call the match_documents Postgres RPC function
    response = supabase.rpc(
        "match_documents",
        {
            "query_embedding": query_embedding,
            "match_threshold": match_threshold,
            "match_count": match_count
        }
    ).execute()
    
    return response.data
