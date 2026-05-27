import os
import librosa
import numpy as np
from pydub import AudioSegment
from pydub.silence import split_on_silence

def process_bird_song(input_file, bird_species, output_dir):
    # Load the audio file
    audio = AudioSegment.from_mp3(input_file)
    
    # Split the audio into chunks based on silence
    chunks = split_on_silence(
        audio,
        min_silence_len=100,  # Adjust this value based on your audio
        silence_thresh=-40,   # Adjust this value based on your audio
        keep_silence=50       # Keep some silence at the beginning and end
    )
    
    # Ensure output directory exists
    os.makedirs(output_dir, exist_ok=True)
    
    short_count = 1
    long_count = 1
    
    for i, chunk in enumerate(chunks):
        # Export chunk to a temporary file
        temp_file = f"temp_chunk_{i}.wav"
        chunk.export(temp_file, format="wav")
        
        # Load the audio file with librosa
        y, sr = librosa.load(temp_file)
        
        # Calculate the duration
        duration = librosa.get_duration(y=y, sr=sr)
        
        # Determine if it's a short or long sample (adjust threshold as needed)
        if duration < 0.3:  # Adjust this threshold based on your needs
            output_file = os.path.join(output_dir, f"{bird_species}_short_{short_count}.wav")
            short_count += 1
        else:
            output_file = os.path.join(output_dir, f"{bird_species}_long_{long_count}.wav")
            long_count += 1
        
        # Export the chunk to the appropriate file
        chunk.export(output_file, format="wav")
        
        # Remove the temporary file
        os.remove(temp_file)
    
    print(f"Processed {short_count - 1} short samples and {long_count - 1} long samples.")

def process_multiple_files(input_dir, output_base_dir):
    for filename in os.listdir(input_dir):
        if filename.endswith(".mp3"):
            bird_species = filename.split("_song.mp3")[0]
            input_file = os.path.join(input_dir, filename)
            output_dir = os.path.join(output_base_dir, bird_species)
            
            print(f"Processing {filename}...")
            process_bird_song(input_file, bird_species, output_dir)
            print(f"Finished processing {filename}")

if __name__ == "__main__":
    import sys
    
    # Get the absolute path of the script's directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Navigate up to the project root directory
    project_root = os.path.dirname(os.path.dirname(script_dir))
    
    # Define the root directory
    root_dir = os.path.join(project_root, "birdnames")
    
    # Set input and output directories
    input_dir = os.path.join(root_dir, "data", "unprocessed")
    output_base_dir = os.path.join(root_dir, "data", "processed")
    
    print(f"Processing files from: {input_dir}")
    print(f"Saving processed files to: {output_base_dir}")
    
    process_multiple_files(input_dir, output_base_dir)