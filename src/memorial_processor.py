#!/usr/bin/env python3
import re
import os
import subprocess
import sys

def parse_memorial_birds(file_path):
    """Extract name, bird species, and age from memorial_birds.md"""
    memorial_data = []
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Pattern to match entries like: **Name** (Age X) - *Bird Species*
    pattern = r'\*\*(.*?)\*\*\s*\(Age\s+(\d+)\)\s*-\s*\*(.*?)\*'
    matches = re.findall(pattern, content)
    
    for match in matches:
        name = match[0].strip()
        age = int(match[1])
        bird_species_full = match[2].strip()
        
        # Convert bird species to lowercase and replace spaces with underscores
        # Remove common words and format for directory names
        bird_species = bird_species_full.lower()
        bird_species = bird_species.replace(' ', '')
        bird_species = bird_species.replace('-', '')
        
        # Map some bird names to match directory names
        bird_mapping = {
            'songthrush': 'throstle',  # Assuming throstle is song thrush
            'bluetit': 'blueTit',
            'greattit': 'greatTit',
            'coaltit': 'coalTit',
            'dartfordwarbler': 'dartfordWarbler',
            'lesserredpoll': 'lesserRedpoll',
            'mistlethrush': 'mistleThrush',
            'greatgreyshrike': 'greatgreyshrike',
            'cornbunting': 'cornbunting',
            'cirlbunting': 'cirlBunting'
        }
        
        if bird_species in bird_mapping:
            bird_species = bird_mapping[bird_species]
        
        memorial_data.append({
            'name': name,
            'age': age,
            'bird_species': bird_species,
            'bird_species_full': bird_species_full
        })
    
    return memorial_data

def process_memorial_birds():
    """Main function to process all memorial birds"""
    # Get paths
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    memorial_file = os.path.join(project_root, 'memorial_birds.md')
    
    # Parse the memorial data
    print("Parsing memorial birds data...")
    memorial_data = parse_memorial_birds(memorial_file)
    print(f"Found {len(memorial_data)} memorial entries")
    
    # Check which bird species have processed audio samples
    processed_dir = os.path.join(project_root, 'data', 'processed')
    available_species = []
    if os.path.exists(processed_dir):
        available_species = [d for d in os.listdir(processed_dir) if os.path.isdir(os.path.join(processed_dir, d))]
    
    print(f"Available processed bird species: {available_species}")
    
    # Process each memorial entry
    success_count = 0
    for entry in memorial_data:
        name = entry['name']
        age = entry['age']
        bird_species = entry['bird_species']
        bird_species_full = entry['bird_species_full']
        
        print(f"\nProcessing: {name} (Age {age}) - {bird_species_full}")
        
        # Check if we have processed samples for this bird species
        if bird_species not in available_species:
            print(f"  WARNING: No processed samples found for '{bird_species}'. Skipping.")
            print(f"  Available species: {', '.join(available_species)}")
            continue
        
        # Calculate silence duration based on age (same logic as batch_process.py)
        silence_duration = age + 1
        
        # Create the command to run bird_tweeter.py
        bird_tweeter_path = os.path.join(script_dir, 'bird_tweeter.py')
        
        # bird_tweeter.py expects input in format: "Name: bird_species silence_duration"
        input_data = f"{name}: {bird_species} {silence_duration}"
        
        try:
            # Run bird_tweeter.py with the input data
            result = subprocess.run(
                [sys.executable, bird_tweeter_path],
                input=input_data,
                text=True,
                capture_output=True,
                check=True
            )
            print(f"  SUCCESS: Generated morse code audio for {name}")
            print(f"  Output: {result.stdout.strip()}")
            success_count += 1
            
        except subprocess.CalledProcessError as e:
            print(f"  ERROR: Failed to process {name}")
            print(f"  Error: {e}")
            print(f"  Stderr: {e.stderr}")
        except Exception as e:
            print(f"  ERROR: Unexpected error processing {name}: {e}")
    
    print(f"\nProcessing complete. Successfully processed {success_count} out of {len(memorial_data)} entries.")

if __name__ == "__main__":
    process_memorial_birds() 