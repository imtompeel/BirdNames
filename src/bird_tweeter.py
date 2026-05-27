import time
import random
import os
from pydub import AudioSegment

# Standalone web app: see web/ in the repository root.

MORSE_CODE_DICT = {
    'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
    'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
    'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
    'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
    'Y': '-.--', 'Z': '--..', ' ': ' '
}

def name_to_morse(name):
    return ' '.join(MORSE_CODE_DICT.get(char.upper(), '') for char in name)

def load_audio_samples(bird_species):
    samples = {'short': [], 'long': []}
    processed_dir = f'data/processed/{bird_species}'
    for file in os.listdir(processed_dir):
        if file.startswith(bird_species):
            if 'short' in file:
                samples['short'].append(AudioSegment.from_wav(os.path.join(processed_dir, file)))
            elif 'long' in file:
                samples['long'].append(AudioSegment.from_wav(os.path.join(processed_dir, file)))
    return samples

def bird_tweet_morse(morse_code, bird_species, silence_duration, output_name):
    samples = load_audio_samples(bird_species)
    result = AudioSegment.silent(duration=0)
    
    for symbol in morse_code:
        if symbol == '.':
            result += random.choice(samples['short'])
        elif symbol == '-':
            result += random.choice(samples['long'])
        elif symbol == ' ':
            result += AudioSegment.silent(duration=300)  # Add silence between words
        result += AudioSegment.silent(duration=250)  # Add silence between symbols
    
    # Add the specified length of silence at the end
    result += AudioSegment.silent(duration=silence_duration * 1000)
    
    # Export the result to a file
    output_file = f"{output_name}.wav"
    result.export(output_file, format="wav")
    print(f"Saved the result as {output_file}")

def main():
    data = input("Enter data (Name: bird_species silence_duration): ")
    name = data.split(':')[0].strip()
    bird_species, silence_duration = data.split(':')[1].strip().split()
    silence_duration = int(silence_duration)

    morse_name = name_to_morse(name)
    output_name = name.replace(' ', '_')
    bird_tweet_morse(morse_name, bird_species, silence_duration, output_name)

if __name__ == "__main__":
    main()