#!/usr/bin/env python3
import os
import re
from pydub import AudioSegment
from datetime import datetime

def parse_memorial_birds(file_path):
    """Extract name, age, bird species, and date from memorial_birds.md"""
    memorial_data = []
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Pattern to match entries like: **Name** (Age X) - *Bird Species* and date
    pattern = r'\*\*(.*?)\*\*\s*\(Age\s+(\d+)\)\s*-\s*\*(.*?)\*\s*\n\*(.*?)\*'
    matches = re.findall(pattern, content, re.MULTILINE)
    
    for match in matches:
        name = match[0].strip()
        age = int(match[1])
        bird_species_full = match[2].strip()
        date_str = match[3].strip()
        
        # Parse the date
        try:
            date_obj = datetime.strptime(date_str, '%d/%m/%Y')
        except ValueError:
            print(f"Warning: Could not parse date '{date_str}' for {name}")
            continue
        
        # Convert bird species to lowercase and replace spaces with underscores
        bird_species = bird_species_full.lower()
        bird_species = bird_species.replace(' ', '')
        bird_species = bird_species.replace('-', '')
        
        # Map some bird names to match directory names
        bird_mapping = {
            'songthrush': 'throstle',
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
            'bird_species_full': bird_species_full,
            'date': date_obj,
            'date_str': date_str
        })
    
    return memorial_data

def get_filename_from_name(name):
    """Convert name to expected filename format"""
    return name.replace(' ', '_') + '.wav'

def combine_memorial_audio():
    """Combine all memorial audio files in chronological order"""
    # Get paths
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    memorial_file = os.path.join(project_root, 'memorial_birds.md')
    audio_dir = os.path.join(project_root, 'Birdnames', '2025')
    
    # Parse the memorial data
    print("Parsing memorial birds data...")
    memorial_data = parse_memorial_birds(memorial_file)
    
    # Sort by date
    memorial_data.sort(key=lambda x: x['date'])
    
    print(f"Found {len(memorial_data)} memorial entries")
    print("Processing in chronological order:")
    
    # Initialize combined audio
    combined_audio = AudioSegment.silent(duration=0)
    
    # Process each entry in chronological order
    success_count = 0
    missing_files = []
    
    for i, entry in enumerate(memorial_data, 1):
        name = entry['name']
        age = entry['age']
        bird_species_full = entry['bird_species_full']
        date_str = entry['date_str']
        
        # Get expected filename
        expected_filename = get_filename_from_name(name)
        audio_file_path = os.path.join(audio_dir, expected_filename)
        
        print(f"{i:2d}. {date_str} - {name} (Age {age}) - {bird_species_full}")
        
        # Check if file exists
        if os.path.exists(audio_file_path):
            try:
                # Load the audio file
                audio_segment = AudioSegment.from_wav(audio_file_path)
                
                # Add to combined audio
                combined_audio += audio_segment
                
                # Add a short silence between entries (1 second)
                combined_audio += AudioSegment.silent(duration=1000)
                
                print(f"     ✓ Added {expected_filename} ({len(audio_segment)/1000:.1f}s)")
                success_count += 1
                
            except Exception as e:
                print(f"     ✗ Error loading {expected_filename}: {e}")
                missing_files.append(f"{name} - Error: {e}")
        else:
            print(f"     ✗ Missing file: {expected_filename}")
            missing_files.append(f"{name} - File not found")
    
    # Export the combined audio
    output_file = os.path.join(project_root, "memorial_birds_combined.wav")
    combined_audio.export(output_file, format="wav")
    
    print(f"\nCombination complete!")
    print(f"Successfully combined {success_count} audio files")
    print(f"Total duration: {len(combined_audio)/1000:.1f} seconds ({len(combined_audio)/60000:.1f} minutes)")
    print(f"Output file: {output_file}")
    
    if missing_files:
        print(f"\nMissing or problematic files ({len(missing_files)}):")
        for missing in missing_files:
            print(f"  - {missing}")

if __name__ == "__main__":
    combine_memorial_audio() 