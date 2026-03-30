from models import *
from inputimeout import inputimeout, TimeoutOccurred
from secrets import SystemRandom
import pygame



class Game:
    def __init__(self, round_count, time_per_round):
        self.correct = 0
        self.round_count = round_count
        self.time_per_round = time_per_round
        self.rounds = []
        for _ in range(round_count):
            type_i = SystemRandom().randint(0, len(CHORD_TYPES.keys()) - 1)
            pitch_i = SystemRandom().randint(0, len(PITCH_CLASSES) - 1)
            voicing_i = SystemRandom().randint(0, 4)
            chord = (PITCH_CLASSES[pitch_i], list(CHORD_TYPES.keys())[type_i], voicing_i)
            current_round = Round(chord, time_per_round)
            self.rounds.append(current_round)
        freq = 44100  # audio CD quality
        bitsize = -16  # unsigned 16 bit
        channels = 2  # 1 is mono, 2 is stereo
        buffer = 1024  # number of samples
        pygame.mixer.init(freq, bitsize, channels, buffer)

    def play(self):
        for i in range(self.round_count):
            if self.rounds[i].play():
                self.correct += 1


class Round:
    def __init__(self, chord, time_per_round):
        self.time_per_round = time_per_round
        self.chord = chord
        self.answer = 'Jxc'

    def play(self):
        pitch_class, chord_type, voicing_i = self.chord
        pygame.mixer.music.load(f"chords/{voicing_i}_{pitch_class}{chord_type}.mid")
        pygame.mixer.music.play()
        try:
            self.answer = inputimeout("Chord type: ", self.time_per_round)
        except TimeoutOccurred:
            return False
        return self.answer == chord_type

    def is_correct(self):
        _, chord_type, _ = self.chord
        return self.answer == chord_type