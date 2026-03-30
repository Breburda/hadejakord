# Source - https://stackoverflow.com/a/11060178
# Posted by Hugh Bothwell
# Retrieved 2026-03-29, License - CC BY-SA 3.0

from midiutil.MidiFile import MIDIFile
from models import *

# create your MIDI object
track = 0   # the only track
time = 0    # start at the beginning
# add some notes
channel = 0
volume = 100
duration = 8

for chord_type in CHORD_TYPES.keys():
    for offset, pitch in enumerate(PITCH_CLASSES):
        for i, voicing in enumerate(CHORD_VOICINGS[chord_type]):
            mf = MIDIFile(1)  # only 1 track
            mf.addTempo(track, time, 120)
            mf.addTrackName(track, time, chord_type + pitch)
            for note in voicing:
                pitch_class = 60 + offset + note
                mf.addNote(track, channel, pitch_class, time, duration, volume)

            with open(f"chords/{i}_{pitch}{chord_type}.mid", 'wb') as output:
                mf.writeFile(output)
