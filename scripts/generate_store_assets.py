import os
from PIL import Image, ImageDraw, ImageFont

def ensure_dir(path):
    if not os.path.exists(path):
        os.makedirs(path, exist_ok=True)

def create_app_icon(output_path, bg_color, symbol_color, text, subtext, size=(1024, 1024)):
    img = Image.new("RGBA", size, bg_color)
    draw = ImageDraw.Draw(img)
    
    # Draw circular badge
    center_x, center_y = size[0] // 2, size[1] // 2
    radius = int(size[0] * 0.42)
    draw.ellipse(
        [center_x - radius, center_y - radius, center_x + radius, center_y + radius],
        fill=(255, 255, 255, 20),
        outline=(255, 255, 255, 60),
        width=8
    )
    
    # Draw medical cross emblem
    cross_width = int(size[0] * 0.18)
    cross_length = int(size[0] * 0.46)
    
    # Vertical cross bar
    draw.rounded_rectangle(
        [center_x - cross_width // 2, center_y - cross_length // 2,
         center_x + cross_width // 2, center_y + cross_length // 2],
        radius=20,
        fill=symbol_color
    )
    # Horizontal cross bar
    draw.rounded_rectangle(
        [center_x - cross_length // 2, center_y - cross_width // 2,
         center_x + cross_length // 2, center_y + cross_width // 2],
        radius=20,
        fill=symbol_color
    )
    
    img.save(output_path, "PNG")
    print(f"Generated {output_path} ({size[0]}x{size[1]})")

def create_splash_icon(output_path, symbol_color, size=(512, 512)):
    img = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    center_x, center_y = size[0] // 2, size[1] // 2
    
    cross_width = int(size[0] * 0.22)
    cross_length = int(size[0] * 0.6)
    
    # Vertical cross bar
    draw.rounded_rectangle(
        [center_x - cross_width // 2, center_y - cross_length // 2,
         center_x + cross_width // 2, center_y + cross_length // 2],
        radius=16,
        fill=symbol_color
    )
    # Horizontal cross bar
    draw.rounded_rectangle(
        [center_x - cross_length // 2, center_y - cross_width // 2,
         center_x + cross_length // 2, center_y + cross_width // 2],
        radius=16,
        fill=symbol_color
    )
    
    img.save(output_path, "PNG")
    print(f"Generated {output_path} ({size[0]}x{size[1]})")

def main():
    citizen_assets = r"C:\Users\user\Desktop\adel\apps\citizen-mobile\assets"
    responder_assets = r"C:\Users\user\Desktop\adel\apps\responder-mobile\assets"
    
    ensure_dir(citizen_assets)
    ensure_dir(responder_assets)
    
    # Citizen: #0A2540 Background, Emerald/Cyan Medical Cross (#00D4B2)
    create_app_icon(os.path.join(citizen_assets, "icon.png"), (10, 37, 64, 255), (0, 212, 178, 255), "MED-RESCUE", "CITIZEN")
    create_app_icon(os.path.join(citizen_assets, "adaptive-icon.png"), (10, 37, 64, 255), (0, 212, 178, 255), "MED-RESCUE", "CITIZEN")
    create_splash_icon(os.path.join(citizen_assets, "splash-icon.png"), (0, 212, 178, 255))
    
    # Responder: #0A192F Background, Bright Coral/Red Cross (#EF4444)
    create_app_icon(os.path.join(responder_assets, "icon.png"), (10, 25, 47, 255), (239, 68, 68, 255), "MED-RESCUE", "RESPONDER")
    create_app_icon(os.path.join(responder_assets, "adaptive-icon.png"), (10, 25, 47, 255), (239, 68, 68, 255), "MED-RESCUE", "RESPONDER")
    create_splash_icon(os.path.join(responder_assets, "splash-icon.png"), (239, 68, 68, 255))

if __name__ == "__main__":
    main()
