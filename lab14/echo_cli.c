/* echo_cli.c — TCP-клиент с повторными попытками connect().
   Запуск: ./echo_cli IP-адрес порт */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <sys/socket.h>

/* по примеру connect_retry() из книги Стивенса и Раго */
int connect_retry(const struct sockaddr_in *addr)
{
    for (int sec = 1; sec <= 8; sec *= 2) {
        int fd = socket(AF_INET, SOCK_STREAM, 0);
        if (connect(fd, (struct sockaddr *) addr,
                    sizeof(*addr)) == 0)
            return fd;                     /* соединение есть */
        perror("connect");
        close(fd);
        printf("повтор через %d с\n", sec);
        sleep(sec);                        /* задержка растёт */
    }
    return -1;
}

int main(int argc, char *argv[])
{
    if (argc < 3) {
        fprintf(stderr, "usage: %s ip port\n", argv[0]);
        return 1;
    }
    struct sockaddr_in srv;
    memset(&srv, 0, sizeof(srv));
    srv.sin_family = AF_INET;
    srv.sin_port = htons(atoi(argv[2]));
    inet_pton(AF_INET, argv[1], &srv.sin_addr);

    int fd = connect_retry(&srv);
    if (fd == -1) {
        fprintf(stderr, "сервер недоступен\n");
        return 1;
    }
    printf("соединение установлено, вводите строки:\n");
    char line[256], buf[256];
    while (fgets(line, sizeof(line), stdin) != NULL) {
        send(fd, line, strlen(line), 0);       /* передача */
        ssize_t n = recv(fd, buf, sizeof(buf) - 1, 0); /* приём */
        if (n <= 0)
            break;
        buf[n] = '\0';
        printf("эхо: %s", buf);
    }
    close(fd);
    return 0;
}
