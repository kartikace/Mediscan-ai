import os
import requests

downloads = {
    "1_WHO_Essential_Medicines_List_2023.pdf": "https://iris.who.int/bitstream/handle/10665/371090/WHO-MHP-HPS-EML-2023.02-eng.pdf",
    "2_MOHFW_National_Mental_Health_Policy_2014.pdf": "https://www.nhp.gov.in/sites/default/files/pdf/national%20mental%20health%20policy%20of%20india%202014.pdf",
    "3_NCVBDC_Dengue_Guidelines_2023.pdf": "https://ncvbdc.mohfw.gov.in/Doc/National-Guidelines-for-Clinical-Management-of-Dengue-Fever-2023.pdf",
    "4_ICMR_Diabetes_Mellitus_Type2_STW.pdf": "https://stw.icmr.org.in/storage/stws/2022-07-28-1659005934-Diabetes%20Mellitus.pdf" # Likely URL based on STW structure
}

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
}

out_dir = r"c:\Users\aditya\newai\medical_guidelines"

for filename, url in downloads.items():
    path = os.path.join(out_dir, filename)
    print(f"Downloading {filename}...")
    try:
        response = requests.get(url, headers=headers, timeout=15)
        if response.status_code == 200:
            with open(path, "wb") as f:
                f.write(response.content)
            print(f"  -> Saved successfully!")
        else:
            print(f"  -> Failed with status {response.status_code}. (Link might be dead or protected)")
    except Exception as e:
        print(f"  -> Error: {e}")

# Note for MSD Manual
msd_note = os.path.join(out_dir, "5_MSD_Manual_Note.txt")
with open(msd_note, "w") as f:
    f.write("MSD Manual Info:\n")
    f.write("The MSD Manual is an interactive website with thousands of pages. It does not exist as a single downloadable PDF.\n")
    f.write("To give this knowledge to Dr. Aayu, you can either:\n")
    f.write("1. Copy-paste specific chapters (like Cardiology or Pediatrics) into text files.\n")
    f.write("2. Upload those text files using the upload_guidelines.py script.\n")

print("\nTask completed.")
