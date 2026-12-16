import io
import soundfile as sf
MUSIC = {
    'ryu':'japan_r_1', 'ken':'usa_k_1', 'honda':'japan_h_1', 'blanka':'brazil_1',
    'guile':'usa_g_1', 'chunli':'china_1', 'zangief':'ussr_1', 'dhalsim':'india_1',
    'balrog':'usa_b_1', 'vega':'spain_1', 'sagat':'thailand_s_1', 'bison':'thailand_b_1',
    'title':'title', 'select':'player_select', 'bonus':'bonus_stage', 'ending':'ending_ryu',
    'continue':'continue', 'versus':'vs', 'victory':'stage_end', 'gameover':'game_over'
}
RATE = 16000
KBPS = 24
FRAME_BYTES = 72 * KBPS * 1000 // RATE
LAME_PRIMING = 1105

def encode(samples):
    target = io.BytesIO()
    sf.write(target, samples, RATE, format='MP3', bitrate_mode='CONSTANT', compression_level=.88)
    data = target.getvalue()
    # libsndfile supplies untagged MPEG 2 Layer III CBR at this rate.
    # Reject incorrect encoders or an unexpected sampling rate before packaging.
    assert len(data) % FRAME_BYTES == 0
    for p in range(0, len(data), FRAME_BYTES):
        assert data[p:p+3] == b'\xff\xf3\x38', (p, data[p:p+4].hex())
    assert len(data)//FRAME_BYTES*576 >= len(samples)+LAME_PRIMING
    return data
