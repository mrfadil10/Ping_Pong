from django.db import migrations, models


def replay_history(apps, schema_editor):
    # Score becomes an Elo rating: replay every recorded match in order to set it.
    from pages.stats import replay
    replay(apps.get_model('pages', 'GameResult'), apps.get_model('pages', 'UserProfile'))


class Migration(migrations.Migration):

    dependencies = [
        ('pages', '0045_recompute_achievements'),
    ]

    operations = [
        migrations.AddField(model_name='gameresult', name='player1_rating',
                            field=models.IntegerField(blank=True, null=True)),
        migrations.AddField(model_name='gameresult', name='player2_rating',
                            field=models.IntegerField(blank=True, null=True)),
        migrations.AddField(model_name='gameresult', name='player1_delta',
                            field=models.IntegerField(blank=True, null=True)),
        migrations.AddField(model_name='gameresult', name='player2_delta',
                            field=models.IntegerField(blank=True, null=True)),
        migrations.AlterField(model_name='userprofile', name='score',
                              field=models.IntegerField(default=1000)),
        migrations.RunPython(replay_history, migrations.RunPython.noop),
    ]
