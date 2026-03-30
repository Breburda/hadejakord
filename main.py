from game import Game
from models import *
from generate_midi import chord_type


def main():
    print("Cǎ ozve se akort a tx napxSeS co ě to za drux a otentruěS. f Uvahu pQxpadǎx txtok:")
    for chord_type in CHORD_TYPES.keys():
        print(chord_type)
    print("dur ě prAzdnx Pecezec taXe ěn entr")
    print("pQxěmnou zAbavu")

    round_count = int(input("poCet kol: "))
    time_per_round = int(input("poCet sekunt na ědno kolo: "))
    print("a uS ědem ědem ǎxtureckxm medem")
    game = Game(int(round_count), int(time_per_round))
    game.play()
    print("sprAvnA otpovjec | tvoě otpovjec |")
    for round_played in game.rounds:
        pitch_class, chord_type, voicing = round_played.chord
        print(f"{chord_type:<16} | {round_played.answer:<14}| " + ("sprAvJE" if round_played.is_correct() else "nesprAvJe"))
        # i = PITCH_CLASSES.index(pitch_class)
        # print([PITCH_CLASSES[(i + note) % 12] for note in CHORD_VOICINGS[chord_type][voicing]])

    print(f"{game.correct}/{round_count}")
    filename = "kotatinko" if game.correct == round_count else "kotatinko_chyba"
    with open(filename, "r") as f:
        kotatinko = f.read()
        print(kotatinko)

if __name__ == '__main__':
    main()

