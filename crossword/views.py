from django.shortcuts import render


def home(request):
    return render(request, 'crossword/home.html')


def game(request, topic):
    topics = {
        'programming': 'Програмування',
        'geography': 'Географія',
        'history': 'Історія'
    }

    if topic not in topics:
        from django.http import Http404
        raise Http404("Кросворд не знайдено")

    return render(request, 'crossword/game.html', {
        'topic': topic,
        'topic_name': topics[topic]
    })
