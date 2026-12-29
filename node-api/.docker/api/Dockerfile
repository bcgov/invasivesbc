FROM node:24-alpine

# set variables
ENV HOME=/opt/app-root

# create source directory
RUN mkdir -p $HOME

WORKDIR $HOME

ADD ./node-api node-api
ADD ./node-api-shared node-api-shared

WORKDIR $HOME/node-api-shared

RUN [ "npm", "ci"]

WORKDIR $HOME/node-api

RUN [ "npm", "ci"]

CMD [ "npm", "run", "dev" ]
