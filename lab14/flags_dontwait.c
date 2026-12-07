/* flags.c — флаги recv(): MSG_PEEK и MSG_WAITALL */
#include <stdio.h>
#include <errno.h>
#include <unistd.h>
#include <sys/socket.h>
#include <sys/wait.h>

int main(void)
{
    int sv[2];
    char buf[16];
    ssize_t n;

    setvbuf(stdout, NULL, _IONBF, 0);
    socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
    if (fork() == 0) {                 /* потомок: отправитель */
        close(sv[0]);
        send(sv[1], "ABCD", 4, 0);
        sleep(1);
        send(sv[1], "EFGH", 4, 0);     /* вторая часть позже */
        sleep(1);
        send(sv[1], "IJKL", 4, 0);
        return 0;
    }
    close(sv[1]);

    n = recv(sv[0], buf, 8, MSG_PEEK);     /* подсмотреть */
    printf("MSG_PEEK:    %.*s (%zd байт)\n", (int) n, buf, n);
    n = recv(sv[0], buf, 8, 0);            /* обычный приём */
    printf("без флагов:  %.*s (%zd байт)\n", (int) n, buf, n);
    n = recv(sv[0], buf, 8, MSG_DONTWAIT);
    if (n == -1) { perror("recv(MSG_DONTWAIT)"); n = 0; }
    printf("MSG_DONTWAIT:  %.*s (%zd байт)\n", (int) n, buf, n);
    wait(NULL);
    close(sv[0]);
    return 0;
}
