import os
import sys

print("Installing huggingface_hub if needed...")
os.system(f"{sys.executable} -m pip install huggingface_hub ultralytics")

from huggingface_hub import hf_hub_download

print("Downloading yolov8-license-plate-detection (ONNX) from HuggingFace...")
try:
    # Model này được chia sẻ công khai bởi ml-debi
    model_path = hf_hub_download(repo_id="ml-debi/yolov8-license-plate-detection", filename="best.onnx")
    
    # Copy về thư mục hiện tại
    target_onnx = "plate_model.onnx"
    import shutil
    shutil.copy(model_path, target_onnx)
    print(f"Successfully downloaded and saved at: {target_onnx}")

except Exception as e:
    print("Error during download:", e)
