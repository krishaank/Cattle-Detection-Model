import os
import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

inference_transforms = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

breed_model = None
disease_model = None

BREED_CLASSES = []
DISEASE_CLASSES = []

def load_models():
    global breed_model, disease_model, BREED_CLASSES, DISEASE_CLASSES
    
    base_dir = os.path.dirname(os.path.dirname(__file__))
    weights_dir = os.path.join(base_dir, "models", "weights")
    
    # Corrected weights mapping based on the inspection
    breed_weights_path = os.path.join(weights_dir, "convnext_tiny_best.pth")
    disease_weights_path = os.path.join(weights_dir, "convnext_cattle_weights.pth")
    
    if os.path.exists(breed_weights_path):
        try:
            checkpoint = torch.load(breed_weights_path, map_location=device)
            BREED_CLASSES = checkpoint.get("class_names", ['Gir', 'Holstein_Friesian', 'Jaffrabadi', 'Jersey', 'Murrah', 'Sahiwal'])
            
            b_model = models.convnext_tiny()
            num_ftrs = b_model.classifier[2].in_features
            b_model.classifier[2] = nn.Linear(num_ftrs, len(BREED_CLASSES))
            
            if "model_state_dict" in checkpoint:
                b_model.load_state_dict(checkpoint["model_state_dict"])
            else:
                b_model.load_state_dict(checkpoint)
                
            b_model = b_model.to(device)
            b_model.eval()
            breed_model = b_model
            print("Loaded Breed Model")
        except Exception as e:
            print("Failed to load breed weights:", e)
    
    if os.path.exists(disease_weights_path):
        try:
            DISEASE_CLASSES = [
                "empty", 
                "Infected_Foot_Image", 
                "Infected_Foot_Image_multiple", 
                "lumpy skin", 
                "lumpy skin_multiple", 
                "Mouth Disease Infected", 
                "Mouth Disease Infected_multiple", 
                "Normal_Healthy_Cow", 
                "Normal_Healthy_Cow_multiple", 
                "Normal_Mouth_Image"
            ]
            
            d_model = models.convnext_tiny()
            num_ftrs = d_model.classifier[2].in_features
            d_model.classifier[2] = nn.Linear(num_ftrs, len(DISEASE_CLASSES))
            
            checkpoint = torch.load(disease_weights_path, map_location=device, weights_only=False)
            if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
                d_model.load_state_dict(checkpoint["model_state_dict"])
            else:
                d_model.load_state_dict(checkpoint)
                
            d_model = d_model.to(device)
            d_model.eval()
            disease_model = d_model
            print("Loaded Disease Model")
        except Exception as e:
            print("Failed to load disease weights:", e)

def predict_breed(image: Image.Image):
    if breed_model is None:
        return {"error": "Breed model is not loaded. Ensure weights are present."}
    
    img_t = inference_transforms(image).unsqueeze(0).to(device)
    with torch.no_grad():
        outputs = breed_model(img_t)
        probs = torch.nn.functional.softmax(outputs, dim=1)
        prob, preds = torch.max(probs, 1)
        idx = preds.item()
        
        return {
            "prediction": BREED_CLASSES[idx] if idx < len(BREED_CLASSES) else f"Unknown ({idx})",
            "confidence": f"{prob.item() * 100:.2f}%"
        }

def predict_disease(image: Image.Image):
    if disease_model is None:
        return {"error": "Disease model is not loaded. Ensure weights are present."}
    
    img_t = inference_transforms(image).unsqueeze(0).to(device)
    with torch.no_grad():
        outputs = disease_model(img_t)
        probs = torch.nn.functional.softmax(outputs, dim=1)
        prob, preds = torch.max(probs, 1)
        idx = preds.item()
        
        return {
            "prediction": DISEASE_CLASSES[idx] if idx < len(DISEASE_CLASSES) else f"Unknown ({idx})",
            "confidence": f"{prob.item() * 100:.2f}%"
        }
