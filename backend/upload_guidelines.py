import asyncio
import os
import sys
from dotenv import load_dotenv

# Load env variables
load_dotenv()
from app.services.rag_service import ingest_document

def extract_pdf_text(file_path):
    try:
        import PyPDF2
        text = ""
        with open(file_path, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n\n"
        return text
    except ImportError:
        print(f"[ERROR] PyPDF2 is not installed. Please run: pip install PyPDF2")
        return None
    except Exception as e:
        print(f"[ERROR] Error reading PDF: {e}")
        return None

async def main(file_path):
    if not os.path.exists(file_path):
        print(f"[ERROR] File not found: {file_path}")
        return
        
    print(f"[*] Reading {file_path}...")
    
    ext = os.path.splitext(file_path)[1].lower()
    
    if ext == ".pdf":
        content = extract_pdf_text(file_path)
        if content is None:
            return
    else:
        # Default to text files
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
            
    if not content.strip():
        print("[ERROR] File is empty or no readable text was found.")
        return
        
    print(f"[*] Uploading to Supabase Knowledge Base (Generating embeddings with NVIDIA NIM)...")
    title = os.path.basename(file_path)
    
    try:
        chunks = await ingest_document(content, metadata={"source": "admin_guidelines", "title": title, "type": ext})
        print(f"[SUCCESS] Inserted {chunks} chunks into the AI Knowledge Base.")
        print("[INFO] Dr. Aayu can now use this information to answer user queries!")
    except Exception as e:
        print(f"[ERROR] Error during upload: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python upload_guidelines.py <path_to_file>")
        print("Supported formats: .txt, .md, .pdf")
    else:
        asyncio.run(main(sys.argv[1]))
