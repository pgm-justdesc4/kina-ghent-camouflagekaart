export function show(screenId) {
    const screens = document.querySelectorAll('.screen');
    screens.forEach(screen => screen.classList.remove('screen--active'));

    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.add('screen--active');
        console.log('Showing screen:', screenId);
    } else {
        console.error('Screen not found:', screenId);
    }
}
