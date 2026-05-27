import subprocess
import csv
import os

def process_birdsong_list(file_path):
    with open(file_path, 'r') as f:
        reader = csv.reader(f, delimiter='\t')
        next(reader)  # Skip the header row
        for row in reader:
            if len(row) == 3:
                name, bird_species, age = row
                
                # Calculate silence duration based on age
                silence_duration = int(age) + 1  # Add 1 second to ensure at least 1 second of silence
                
                # Run bird_tweeter.py for each entry
                script_dir = os.path.dirname(os.path.abspath(__file__))
                bird_tweeter_path = os.path.join(script_dir, 'bird_tweeter.py')
                cmd = ['python', bird_tweeter_path, name, bird_species, str(silence_duration)]
                
                try:
                    subprocess.run(cmd, check=True)
                    print(f"Processed: {name} - {bird_species}")
                except subprocess.CalledProcessError as e:
                    print(f"Error processing: {name} - {bird_species}")
                    print(f"Error details: {str(e)}")

if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    birdsong_list_path = os.path.join(script_dir, 'birdsong_list.txt')
    process_birdsong_list(birdsong_list_path)